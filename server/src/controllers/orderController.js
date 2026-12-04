import mongoose from "mongoose";
import Order from "../models/order.js";
import Cart from "../models/cart.js";
import Product from "../models/products.js";
import User from "../models/user.js";
import Coupon from "../models/coupon.js";
import Offer from "../models/offer.js";
import CouponUsage from "../models/couponUsage.js";
import calculateOfferPrice from "../utils/calculateOfferPrice.js";
import StockAdjustment from "../models/StockAdjustment.js";
import { debitWallet ,creditWallet} from "../services/walletService.js";
import { decreaseStock } from "./productController.js";


const ORDER_STATUS_TRANSITIONS = {
    Pending: ["Confirmed", "Cancelled"],
    Confirmed: ["Shipped", "Cancelled"],
    Shipped: ["Out for Delivery"],
    "Out for Delivery": ["Delivered"],
    Delivered: [],
    Cancelled: []
};

export const createOrder = async (req, res, next) => {
    let session;

    try {
        if (req.user.role !== "user") {
            return res.status(403).json({
                success: false,
                message: "User access only"
            });
        }

        const {
            checkoutType,
            productId,
            variantId,
            quantity,
            addressId,
            idempotencyKey,
            couponCode,
            paymentMethod
        } = req.body;

        if (!idempotencyKey || typeof idempotencyKey !== "string") {
            return res.status(400).json({
                success: false,
                message: "Idempotency key is required"
            });
        }

        const existingOrder = await Order.findOne({
            userId: req.user._id,
            idempotencyKey
        });

        if (existingOrder) {
            return res.status(200).json({
                success: true,
                message: "Order already exists",
                order: existingOrder
            });
        }

        if (!["BuyNow", "Cart"].includes(checkoutType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid checkout type"
            });
        }

        if (!["COD", "Razorpay", "Wallet"].includes(paymentMethod)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment method"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(addressId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid address ID"
            });
        }

        const selectedAddress = req.user.addresses.id(addressId);

        if (!selectedAddress) {
            return res.status(404).json({
                success: false,
                message: "Address not found"
            });
        }

        const getOfferDetails = async (product, variant) => {
            const currentDate = new Date();

            const applicableOffers = await Offer.find({
                status: "Active",
                startDate: { $lte: currentDate },
                endDate: { $gte: currentDate },
                $or: [
                    {
                        offerType: "Product",
                        products: product._id
                    },
                    {
                        offerType: "Category",
                        categories: product.categoryId
                    }
                ]
            }).lean();

            const priceDetails = calculateOfferPrice(
                variant.price,
                applicableOffers
            );

            const appliedOffer = priceDetails.appliedOffer;

            return {
                price: variant.price,
                originalPrice: variant.originalPrice,
                discountPercentage: priceDetails.discountPercentage,
                discountAmount: priceDetails.discountAmount,
                finalPrice: priceDetails.finalPrice,
                appliedOffer: appliedOffer
                    ? {
                        offerId: appliedOffer._id,
                        offerName: appliedOffer.name,
                        offerType: appliedOffer.offerType,
                        discountPercentage: appliedOffer.discountPercentage
                    }
                    : {
                        offerId: null,
                        offerName: null,
                        offerType: null,
                        discountPercentage: 0
                    }
            };
        };

        let orderItems = [];

        if (checkoutType === "BuyNow") {
            if (
                !mongoose.Types.ObjectId.isValid(productId) ||
                !mongoose.Types.ObjectId.isValid(variantId) ||
                !Number.isInteger(quantity) ||
                quantity < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product, variant or quantity"
                });
            }

            const product = await Product.findOne({
                _id: productId,
                isPublished: true,
                isDeleted: false
            });

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: "Product not available"
                });
            }

            const variant = product.variants.id(variantId);

            if (!variant || !variant.isActive) {
                return res.status(404).json({
                    success: false,
                    message: "Selected variant not available"
                });
            }

            if (variant.stock < quantity) {
                return res.status(400).json({
                    success: false,
                    message: "Insufficient stock"
                });
            }

            const priceDetails = await getOfferDetails(product, variant);

            orderItems.push({
                productId: product._id,
                variantId: variant._id,
                productName: product.name,
                productImage: product.images[0],
                quantity,
                ...priceDetails,
                total: priceDetails.finalPrice * quantity
            });
        }

        if (checkoutType === "Cart") {
            const cart = await Cart.findOne({
                userId: req.user._id
            });

            if (!cart || cart.items.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Your cart is empty"
                });
            }

            for (const item of cart.items) {
                const product = await Product.findById(item.productId);

                if (!product || !product.isPublished || product.isDeleted) {
                    return res.status(400).json({
                        success: false,
                        message: "One or more products are unavailable"
                    });
                }

                const variant = product.variants.id(item.variantId);

                if (!variant || !variant.isActive) {
                    return res.status(400).json({
                        success: false,
                        message: "One or more product variants are unavailable"
                    });
                }

                if (variant.stock < item.quantity) {
                    return res.status(400).json({
                        success: false,
                        message: `${product.name} has insufficient stock`
                    });
                }

                const priceDetails = await getOfferDetails(product, variant);

                orderItems.push({
                    productId: product._id,
                    variantId: variant._id,
                    productName: product.name,
                    productImage: product.images[0],
                    quantity: item.quantity,
                    ...priceDetails,
                    total: priceDetails.finalPrice * item.quantity
                });
            }
        }

        const originalSubtotal = orderItems.reduce(
            (total, item) => total + item.price * item.quantity,
            0
        );

        const offerDiscount = orderItems.reduce(
            (total, item) => total + item.discountAmount * item.quantity,
            0
        );

        const subtotal = orderItems.reduce(
            (total, item) => total + item.total,
            0
        );

        let discount = 0;
        let appliedCouponCode = null;
        let couponToApply = null;

        if (couponCode) {
            if (typeof couponCode !== "string" || !couponCode.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid coupon code"
                });
            }

            const coupon = await Coupon.findOne({
                code: couponCode.trim().toUpperCase(),
                isActive: true
            });

            if (!coupon) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid coupon code"
                });
            }

            const now = new Date();

            if (now < coupon.startDate || now > coupon.expiryDate) {
                return res.status(400).json({
                    success: false,
                    message: "Coupon is not currently valid"
                });
            }

            if (
                coupon.usageLimit !== null &&
                (coupon.usedCount + (coupon.reservedCount || 0)) >= coupon.usageLimit
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Coupon usage limit reached"
                });
            }
            if (subtotal < coupon.minPurchase) {
                return res.status(400).json({
                    success: false,
                    message: `Minimum purchase amount is ₹${coupon.minPurchase}`
                });
            }

            if (coupon.discountType === "Percentage") {
                discount = (subtotal * coupon.discountValue) / 100;

                if (coupon.maxDiscount !== null) {
                    discount = Math.min(discount, coupon.maxDiscount);
                }
            } else {
                discount = coupon.discountValue;
            }

            discount = Math.min(discount, subtotal);
            discount = Math.round(discount * 100) / 100;

            appliedCouponCode = coupon.code;
            couponToApply = coupon;
        }

        const deliveryCharge = subtotal >= 1000 ? 0 : 50;

        const totalAmount = Math.max(
            0,
            Math.round((subtotal - discount + deliveryCharge) * 100) / 100
        );

        const orderData = {
            userId: req.user._id,
            idempotencyKey,
            items: orderItems,
            shippingAddress: selectedAddress,
            originalSubtotal,
            offerDiscount,
            subtotal,
            discount,
            deliveryCharge,
            totalAmount,
            couponCode: appliedCouponCode,
            paymentMethod,
            checkoutType,
            orderStatus: "Pending",
            paymentStatus: paymentMethod === "Wallet" ? "Paid" : "Pending",
            statusHistory: [
                {
                    status: "Pending",
                    changedBy: req.user._id,
                    reason: null
                }
            ]            
        };

        session = await mongoose.startSession();

        let newOrder;

        await session.withTransaction(async () => {
        if (couponToApply) {
            const existingUsage = await CouponUsage.findOne({
                couponId: couponToApply._id,
                userId: req.user._id
            }).session(session);

            if (existingUsage) {
                const error = new Error(
                    existingUsage.status === "Used"
                        ? "You have already used this coupon"
                        : "You already have an order with this coupon pending payment"
                );
                error.statusCode = 400;
                throw error;
            }

            const updatedCoupon = await Coupon.findOneAndUpdate(
                {
                    _id: couponToApply._id,
                    isActive: true,
                    startDate: { $lte: new Date() },
                    expiryDate: { $gte: new Date() },
                    $or: [
                        { usageLimit: null },
                        {
                            $expr: {
                                $lt: [
                                    {
                                        $add: [
                                            "$usedCount",
                                            { $ifNull: ["$reservedCount", 0] }
                                        ]
                                    },
                                    "$usageLimit"
                                ]
                            }
                        }
                    ]
                },
                {
                    $inc: {
                        [paymentMethod === "Razorpay" ? "reservedCount" : "usedCount"]: 1
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!updatedCoupon) {
                const error = new Error(
                    "Coupon usage limit reached or coupon is no longer valid"
                );
                error.statusCode = 400;
                throw error;
            }
        }

            newOrder = new Order(orderData);

            await newOrder.save({ session });

            if (couponToApply) {
                await CouponUsage.create(
                    [{
                        couponId: couponToApply._id,
                        userId: req.user._id,
                        orderId: newOrder._id,
                        status: paymentMethod === "Razorpay" ? "Reserved" : "Used"
                    }],
                    { session }
                );
            }            

            if (paymentMethod === "Wallet") {
                try {
                    await debitWallet({
                        userId: req.user._id,
                        amount: totalAmount,
                        description: "Wallet payment for order",
                        orderId: newOrder._id,
                        session
                    });
                } catch (error) {
                    if (
                        
                        error.message ===
                        "Insufficient wallet balance or user not found"
                    ) {
                        error.statusCode = 400;
                    }

                    throw error;

                }
                await decreaseStock(newOrder, session);
            }

            if (
                checkoutType === "Cart" &&
                ["COD", "Wallet"].includes(paymentMethod)
            ) {
                await Cart.updateOne(
                    { userId: req.user._id },
                    { $set: { items: [] } },
                    { session }
                );
            }
        });

        return res.status(201).json({
            success: true,
            message: "Order created successfully",
            order: newOrder
        });

    } catch (error) {
        if (error.code === 11000 && req.body.idempotencyKey) {
            const existingOrder = await Order.findOne({
                userId: req.user._id,
                idempotencyKey: req.body.idempotencyKey
            });

            if (existingOrder) {
                return res.status(200).json({
                    success: true,
                    message: "Order already exists",
                    order: existingOrder
                });
            }
        }

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }

        next(error);

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};
export const getMyOrders = async (req, res, next) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);

        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 2, 1),
            20
        );

        const skip = (page - 1) * limit;

        const search = (req.query.search || "").trim().replace(/^#/, "");
        const status = req.query.status || "";
        const sort = req.query.sort || "latest";

        const allowedStatuses = [
            "Pending",
            "Confirmed",
            "Shipped",
            "Out for Delivery",
            "Delivered",
            "Cancelled",
            "Returned"
        ];

        const allowedSorts = ["latest", "oldest"];

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        if (!allowedSorts.includes(sort)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sort option"
            });
        }

        const filter = {
            userId: req.user._id
        };

        if (search) {
            if (!mongoose.Types.ObjectId.isValid(search)) {
                return res.status(200).json({
                    success: true,
                    orders: [],
                    pagination: {
                        currentPage: page,
                        totalPages: 0,
                        totalOrders: 0,
                        limit
                    }
                });
            }

            filter._id = new mongoose.Types.ObjectId(search);
        }

        if (status === "Returned" || status === "Cancelled") {
            filter.items = {
                $elemMatch: {
                    itemStatus: status
                }
            };
        } else if (status) {
            filter.orderStatus = status;
        }
        const sortOptions = {
            createdAt: sort === "oldest" ? 1 : -1
        };

        const [orders, totalOrders] = await Promise.all([
            Order.find(filter)
                .sort(sortOptions)
                .skip(skip)
                .limit(limit),

            Order.countDocuments(filter)
        ]);
        const formattedOrders = orders.map(order => {
            const orderData = order.toObject();

            if (status === "Returned" || status === "Cancelled") {
                orderData.items = orderData.items.filter(
                    item => item.itemStatus === status
                );
            }

            return orderData;
        });
        return res.status(200).json({
            success: true,
            orders:formattedOrders,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalOrders / limit),
                totalOrders,
                limit
            }
        });

    } catch (error) {
        next(error);
    }
};
export const getOrderDetails = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const order = await Order.findOne({
            _id: id,
            userId: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        return res.status(200).json({
            success: true,
            order
        });

    } catch (error) {
        next(error);
    }
};
export const getAllOrders = async (req, res, next) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);

        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 10, 1),
            50
        );

        const skip = (page - 1) * limit;

        const search = (req.query.search || "").trim().replace(/^#/, "");
        const status = req.query.status || "";
        const sort = req.query.sort || "latest";

        const allowedStatuses = [
            "Pending",
            "Confirmed",
            "Shipped",
            "Out for Delivery",
            "Delivered",
            "Cancelled",
            "Returned"
        ];

        const allowedSorts = ["latest", "oldest"];

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        if (!allowedSorts.includes(sort)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sort option"
            });
        }

        const sortOptions = {
            createdAt: sort === "oldest" ? 1 : -1
        };

        const filter = {};

        if (status === "Returned" || status === "Cancelled") {
            filter.items = {
                $elemMatch: {
                    itemStatus: status
                }
            };
        } else if (status) {
            filter.orderStatus = status;
        }

        if (search) {
            const searchConditions = [];

            if (mongoose.Types.ObjectId.isValid(search)) {
                searchConditions.push({
                    _id: search
                });
            }

            const matchingUsers = await User.find({
                $or: [
                    { name: { $regex: search, $options: "i" } },
                    { email: { $regex: search, $options: "i" } },
                    { phone: { $regex: search, $options: "i" } }
                ]
            }).select("_id");

            const userIds = matchingUsers.map(user => user._id);

            if (userIds.length > 0) {
                searchConditions.push({
                    userId: { $in: userIds }
                });
            }

            if (searchConditions.length === 0) {
                return res.status(200).json({
                    success: true,
                    orders: [],
                    summary: {
                        totalOrders: 0,
                        pendingOrders: 0,
                        deliveredOrders: 0,
                        cancelledOrders: 0
                    },
                    pagination: {
                        currentPage: page,
                        totalPages: 0,
                        totalOrders: 0,
                        limit
                    }
                });
            }

            filter.$or = searchConditions;
        }

        const [
            orders,
            totalOrders,
            pendingOrders,
            deliveredOrders,
            cancelledOrders,
            allOrdersCount
        ] = await Promise.all([
            Order.find(filter)
                .populate("userId", "name email phone")
                .sort(sortOptions)
                .skip(skip)
                .limit(limit),

            Order.countDocuments(filter),

            Order.countDocuments({ orderStatus: "Pending" }),

            Order.countDocuments({ orderStatus: "Delivered" }),

            Order.countDocuments({ orderStatus: "Cancelled" }),

            Order.countDocuments()
        ]);

        const formattedOrders = orders.map(order => {
        const orderData = order.toObject();

        if (status === "Returned" || status === "Cancelled") {
            orderData.matchingItems = order.items.filter(
                item => item.itemStatus === status
            );
        }

           return orderData;
        });

        return res.status(200).json({
            success: true,
            orders:formattedOrders,
            summary: {
                totalOrders: allOrdersCount,
                pendingOrders,
                deliveredOrders,
                cancelledOrders
            },
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalOrders / limit),
                totalOrders,
                limit
            }
        });

    } catch (error) {
        next(error);
    }
};
export const getAdminOrderDetails = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const order = await Order.findById(id)
            .populate("userId", "name email phone");

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        return res.status(200).json({
            success: true,
            order
        });

    } catch (error) {
        next(error);
    }
};
export const updateOrderStatus = async (req, res, next) => {
    let session;

    try {
        const { id } = req.params;
        const { orderStatus } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const allowedStatuses = [
            "Confirmed",
            "Shipped",
            "Out for Delivery",
            "Delivered"
        ];

        if (!allowedStatuses.includes(orderStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        session = await mongoose.startSession();

        let updatedOrder;

        await session.withTransaction(async () => {
            const order = await Order.findById(id).session(session);

            if (!order) {
                const error = new Error("Order not found");
                error.statusCode = 404;
                throw error;
            }

            if (
                order.orderStatus === "Cancelled" ||
                order.orderStatus === "Delivered"
            ) {
                const error = new Error("This order cannot be updated");
                error.statusCode = 400;
                throw error;
            }

            if (
                order.paymentMethod === "Razorpay" &&
                order.paymentStatus !== "Paid"
            ) {
                const error = new Error(
                    "Payment must be completed before fulfillment"
                );
                error.statusCode = 400;
                throw error;
            }

            if (
                order.paymentMethod === "Wallet" &&
                order.paymentStatus !== "Paid"
            ) {
                const error = new Error(
                    "Wallet payment must be completed first"
                );
                error.statusCode = 400;
                throw error;
            }

            if (
                !ORDER_STATUS_TRANSITIONS[order.orderStatus]?.includes(orderStatus)
            ) {
                const error = new Error("Invalid order status transition");
                error.statusCode = 400;
                throw error;
            }

            if (
                order.paymentMethod === "COD" &&
                order.orderStatus === "Pending" &&
                orderStatus === "Confirmed"
            ) {
                await decreaseStock(order, session);
            }

            order.orderStatus = orderStatus;

            order.items.forEach(item => {
                if (
                    item.itemStatus !== "Cancelled" &&
                    item.itemStatus !== "Returned"
                ) {
                    item.itemStatus = orderStatus;
                }
            });

            order.statusHistory.push({
                status: orderStatus,
                changedBy: req.user._id,
                reason: null
            });

            await order.save({ session });

            updatedOrder = order;
        });

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order: updatedOrder
        });

    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }

        if (error.message?.startsWith("Insufficient stock for")) {
            return res.status(409).json({
                success: false,
                message: error.message
            });
        }

        next(error);

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};


export const cancelOrder = async (req, res, next) => {
    let session;

    try {
        const { id } = req.params;
        const { itemId, cancellationReason } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(itemId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order item ID"
            });
        }

        if (
            cancellationReason !== undefined &&
            typeof cancellationReason !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid cancellation reason"
            });
        }

        const reason = cancellationReason?.trim() || null;

        session = await mongoose.startSession();

        let order;
        let refundAmount = 0;

        await session.withTransaction(async () => {
            order = await Order.findOne({
                _id: id,
                userId: req.user._id
            }).session(session);

            if (!order) {
                return;
            }

            const item = order.items.id(itemId);

            if (!item) {
                order = null;
                return;
            }

            if (!["Pending", "Confirmed"].includes(item.itemStatus)) {
                order = null;
                return;
            }

            const subtotal = order.subtotal;
            const couponDiscount = order.discount || 0;

            if (subtotal <= 0 || item.total <= 0) {
                throw new Error("Invalid order item amount");
            }

            const itemIndex = order.items.findIndex(
                entry => entry._id.equals(item._id)
            );

            if (itemIndex === -1) {
                order = null;
                return;
            }

            const discountShares = order.items.map((entry, index) => {
                if (index === order.items.length - 1) {
                    return 0;
                }

                return Math.round(
                    (couponDiscount * entry.total / subtotal) * 100
                ) / 100;
            });

            const allocatedDiscount = Math.round(
                (
                    couponDiscount -
                    discountShares.reduce(
                        (sum, share) => sum + share,
                        0
                    )
                ) * 100
            ) / 100;

            discountShares[order.items.length - 1] = allocatedDiscount;

            const itemDiscountShare = discountShares[itemIndex];

            refundAmount = Math.max(
                0,
                Math.round(
                    (item.total - itemDiscountShare) * 100
                ) / 100
            );

            const remainingItems = order.items.filter(
                entry =>
                    !entry._id.equals(item._id) &&
                    !["Cancelled", "Returned"].includes(entry.itemStatus)
            );

            const isLastActiveItem = remainingItems.length === 0;

            if (isLastActiveItem) {
                refundAmount = Math.round(
                    (refundAmount + (order.deliveryCharge || 0)) * 100
                ) / 100;
            }

            const stockDeduction = await StockAdjustment.findOne({
                orderId: order._id,
                orderItemId: item._id,
                action: "DECREASE"
            }).session(session);

            if (stockDeduction) {
                const existingRestoration = await StockAdjustment.findOne({
                    orderId: order._id,
                    orderItemId: item._id,
                    action: "CANCEL_RESTORE"
                }).session(session);

                if (!existingRestoration) {
                    const result = await Product.updateOne(
                        {
                            _id: item.productId,
                            variants: {
                                $elemMatch: {
                                    _id: item.variantId
                                }
                            }
                        },
                        {
                            $inc: {
                                "variants.$.stock": item.quantity
                            }
                        },
                        { session }
                    );

                    if (result.modifiedCount !== 1) {
                        throw new Error(
                            `Stock restoration failed for ${item.productName}`
                        );
                    }

                    await StockAdjustment.create(
                        [{
                            orderId: order._id,
                            orderItemId: item._id,
                            productId: item.productId,
                            variantId: item.variantId,
                            quantity: item.quantity,
                            action: "CANCEL_RESTORE"
                        }],
                        { session }
                    );
                }
            }            

            item.itemStatus = "Cancelled";
            item.cancellation.reason = reason;
            item.cancellation.cancelledAt = new Date();
            item.cancellation.cancelledBy = req.user._id;
            item.cancellation.refundAmount = refundAmount;

            if (
                refundAmount > 0 &&
                ["Razorpay", "Wallet"].includes(order.paymentMethod) &&
                order.paymentStatus === "Paid"
            ) {
                await creditWallet({
                    userId: req.user._id,
                    amount: refundAmount,
                    description: `Refund for cancelled item ${item.productName}`,
                    orderId: order._id,
                    orderItemId: item._id,
                    session
                });
            }

            const allItemsCancelled = order.items.every(
                entry => entry.itemStatus === "Cancelled"
            );

            if (allItemsCancelled) {
                order.orderStatus = "Cancelled";
                order.cancellationReason = reason;
                order.cancelledAt = new Date();
                order.cancelledBy = req.user._id;

                order.statusHistory.push({
                    status: "Cancelled",
                    changedBy: req.user._id,
                    reason
                });

                if (
                    ["Razorpay", "Wallet"].includes(order.paymentMethod) &&
                    order.paymentStatus === "Paid"
                ) {
                    order.paymentStatus = "Refunded";
                }

                if (
                    order.paymentMethod === "Razorpay" &&
                    order.paymentStatus === "Pending" &&
                    order.couponCode
                ) {
                    const coupon = await Coupon.findOne({
                        code: order.couponCode
                    }).session(session);

                    if (!coupon) {
                        throw new Error("Coupon not found");
                    }

                    const usage = await CouponUsage.findOneAndDelete({
                        couponId: coupon._id,
                        userId: req.user._id,
                        orderId: order._id,
                        status: "Reserved"
                    }).session(session);

                    if (usage) {
                        const updatedCoupon = await Coupon.updateOne(
                            {
                                _id: coupon._id,
                                reservedCount: { $gte: 1 }
                            },
                            {
                                $inc: {
                                    reservedCount: -1
                                }
                            },
                            { session }
                        );

                        if (updatedCoupon.modifiedCount !== 1) {
                            throw new Error(
                                "Coupon reservation count update failed"
                            );
                        }
                    }
                }
            }

            await order.save({ session });
        });

        if (!order) {
            const existingOrder = await Order.findOne({
                _id: id,
                userId: req.user._id
            });

            if (!existingOrder) {
                return res.status(404).json({
                    success: false,
                    message: "Order not found"
                });
            }

            return res.status(400).json({
                success: false,
                message: "This order item cannot be cancelled"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Order item cancelled successfully",
            refundAmount,
            order
        });

    } catch (error) {
        next(error);

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};


export const requestOrderReturn = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { itemId, reason } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(itemId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order item ID"
            });
        }

        if (typeof reason !== "string" || !reason.trim()) {
            return res.status(400).json({
                success: false,
                message: "Return reason is required"
            });
        }

        const order = await Order.findOneAndUpdate(
            {
                _id: id,
                userId: req.user._id,
                items: {
                    $elemMatch: {
                        _id: itemId,
                        itemStatus: "Delivered",
                        "returnRequest.status": "Not Requested"
                    }
                }
            },
            {
                $set: {
                    "items.$.returnRequest.status": "Requested",
                    "items.$.returnRequest.reason": reason.trim(),
                    "items.$.returnRequest.requestedAt": new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!order) {
            return res.status(400).json({
                success: false,
                message: "Item is not eligible for return or a return request already exists"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Item return request submitted successfully",
            order
        });

    } catch (error) {
        next(error);
    }
};



export const getAllReturnRequests = async (req, res, next) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);

        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 10, 1),
            50
        );

        const skip = (page - 1) * limit;

        const status = req.query.status || "Requested";

        const allowedStatuses = [
            "Requested",
            "Approved",
            "Rejected",
            "Returned"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid return status"
            });
        }

        const filter = {
            "items.returnRequest.status": status
        };

        const [orders, totalRequests] = await Promise.all([
            Order.find(filter)
                .populate("userId", "name email phone")
                .sort({ "items.returnRequest.requestedAt": -1 })
                .skip(skip)
                .limit(limit),

            Order.countDocuments(filter)
        ]);

        const returnRequests = [];

        orders.forEach((order) => {
            order.items.forEach((item) => {
                if (item.returnRequest?.status === status) {
                    returnRequests.push({
                        orderId: order._id,
                        orderDate: order.createdAt,
                        customer: order.userId,
                        paymentMethod: order.paymentMethod,
                        paymentStatus: order.paymentStatus,
                        shippingAddress: order.shippingAddress,
                        item
                    });
                }
            });
        });

        return res.status(200).json({
            success: true,
            returnRequests,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalRequests / limit),
                totalRequests,
                limit
            }
        });

    } catch (error) {
        next(error);
    }
};


export const updateReturnStatus = async (req, res, next) => {
    let session;

    try {
        const { id } = req.params;
        const { itemId, status, adminReason } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(itemId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order item ID"
            });
        }

        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid return status"
            });
        }

        session = await mongoose.startSession();

        let order;
        let refundAmount = 0;

        await session.withTransaction(async () => {
            order = await Order.findOne({
                _id: id,
                "items._id": itemId,
                "items.returnRequest.status": "Requested"
            }).session(session);

            if (!order) {
                return;
            }

            const item = order.items.id(itemId);

            if (
                !item ||
                item.itemStatus !== "Delivered" ||
                item.returnRequest.status !== "Requested"
            ) {
                order = null;
                return;
            }

            if (status === "Rejected") {
                item.returnRequest.status = "Rejected";
                item.returnRequest.adminReason = adminReason?.trim() || null;
                item.returnRequest.reviewedAt = new Date();
                item.returnRequest.reviewedBy = req.user._id;

                await order.save({ session });
                return;
            }

            const stockDeduction = await StockAdjustment.findOne({
                orderId: order._id,
                orderItemId: item._id,
                action: "DECREASE"
            }).session(session);

            if (stockDeduction) {
                const existingRestoration = await StockAdjustment.findOne({
                    orderId: order._id,
                    orderItemId: item._id,
                    action: "RETURN_RESTORE"
                }).session(session);

                if (!existingRestoration) {
                    const result = await Product.updateOne(
                        {
                            _id: item.productId,
                            variants: {
                                $elemMatch: {
                                    _id: item.variantId
                                }
                            }
                        },
                        {
                            $inc: {
                                "variants.$.stock": item.quantity
                            }
                        },
                        { session }
                    );

                    if (result.modifiedCount !== 1) {
                        throw new Error(
                            `Stock restoration failed for ${item.productName}`
                        );
                    }

                    await StockAdjustment.create(
                        [{
                            orderId: order._id,
                            orderItemId: item._id,
                            productId: item.productId,
                            variantId: item.variantId,
                            quantity: item.quantity,
                            action: "RETURN_RESTORE"
                        }],
                        { session }
                    );
                }
            }            

            const couponDiscount = Number(order.discount || 0);
            const subtotal = Number(order.subtotal || 0);

            const itemDiscountShare = subtotal > 0
                ? (couponDiscount * Number(item.total)) / subtotal
                : 0;

            refundAmount = Math.max(
                0,
                Number(item.total) - itemDiscountShare
            );

            item.returnRequest.refundAmount = refundAmount;

            item.returnRequest.status = "Approved";
            item.returnRequest.adminReason = adminReason?.trim() || null;
            item.returnRequest.reviewedAt = new Date();
            item.returnRequest.reviewedBy = req.user._id;
            item.returnRequest.completedAt = new Date();
            item.returnRequest.refundedAt = new Date();

            item.itemStatus = "Returned";

            if (refundAmount > 0) {
                await creditWallet({
                    userId: order.userId,
                    amount: refundAmount,
                    description: `Refund for returned item ${item.productName}`,
                    orderId: order._id,
                    orderItemId: item._id,
                    session
                });
            }

            const allItemsCompleted = order.items.every(
                (orderItem) =>
                    ["Cancelled", "Returned"].includes(orderItem.itemStatus)
            );

            if (allItemsCompleted) {
                order.orderStatus = "Returned";
                order.paymentStatus = "Refunded";

                order.statusHistory.push({
                    status: "Returned",
                    changedBy: req.user._id,
                    reason: "All order items have been returned or cancelled"
                });
            }

            await order.save({ session });
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Return request not found or already reviewed"
            });
        }

        return res.status(200).json({
            success: true,
            message: status === "Approved"
                ? `Return approved. Refund of ₹${refundAmount.toFixed(2)} credited to wallet`
                : "Return request rejected successfully",
            order
        });

    } catch (error) {
        next(error);
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

