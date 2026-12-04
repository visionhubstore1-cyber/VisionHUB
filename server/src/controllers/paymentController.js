import mongoose from "mongoose";
import razorpay from "../utils/razorpay.js";
import Order from "../models/order.js";
import crypto from "crypto";
import Cart from "../models/cart.js";
import Coupon from "../models/coupon.js";
import CouponUsage from "../models/couponUsage.js";
import { decreaseStock } from "./productController.js";
import { creditWallet } from "../services/walletService.js";

export const createRazorpayOrder = async (req, res, next) => {
    try {
        const { orderId } = req.body;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "Order ID is required"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            userId: req.user._id,
            paymentMethod: "Razorpay",
            paymentStatus: "Pending"
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Valid pending order not found"
            });
        }

        let razorpayOrder;

        if (order.razorpayOrderId) {
            razorpayOrder = await razorpay.orders.fetch(
                order.razorpayOrderId
            );
        } else {
            razorpayOrder = await razorpay.orders.create({
                amount: Math.round(order.totalAmount * 100),
                currency: "INR",
                receipt: `order_${order._id}`
            });

            order.razorpayOrderId = razorpayOrder.id;
            await order.save();
        }

        return res.status(200).json({
            success: true,
            message: "Razorpay order ready",
            razorpayOrder
        });

    } catch (error) {
        next(error);
    }
};


export const verifyRazorpayPayment = async (req, res, next) => {
    try {
        const {
            orderId,
            razorpay_payment_id,
            razorpay_signature
        } = req.body;

        if (!orderId || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({
                success: false,
                message: "Payment details are required"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            userId: req.user._id,
            paymentMethod: "Razorpay"
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.paymentStatus === "Paid") {
            return res.status(200).json({
                success: true,
                message: "Payment already verified",
                order
            });
        }

        if (order.paymentStatus === "Refunded") {
            return res.status(200).json({
                success: true,
                message: "Payment amount has already been credited to your wallet",
                order
            });
        }

        if (!order.razorpayOrderId) {
            return res.status(400).json({
                success: false,
                message: "Razorpay order not found"
            });
        }

        const generatedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${order.razorpayOrderId}|${razorpay_payment_id}`)
            .digest("hex");

        const signatureBuffer = Buffer.from(generatedSignature);
        const receivedSignatureBuffer = Buffer.from(razorpay_signature);

        if (
            signatureBuffer.length !== receivedSignatureBuffer.length ||
            !crypto.timingSafeEqual(
                signatureBuffer,
                receivedSignatureBuffer
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment signature verification failed"
            });
        }

        const payment = await razorpay.payments.fetch(
            razorpay_payment_id
        );

        if (
            payment.order_id !== order.razorpayOrderId ||
            payment.amount !== Math.round(order.totalAmount * 100) ||
            payment.currency !== "INR" ||
            payment.status !== "captured"
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment is not successfully captured"
            });
        }

        const session = await mongoose.startSession();

        let verifiedOrder;
        let stockError = null;

        try {
            await session.withTransaction(async () => {
                const currentOrder = await Order.findOne({
                    _id: order._id,
                    userId: req.user._id,
                    paymentMethod: "Razorpay"
                }).session(session);

                if (!currentOrder) {
                    throw new Error("Order not found");
                }

 
                if (currentOrder.paymentStatus === "Paid") {
                    verifiedOrder = currentOrder;
                    return;
                }

                if (currentOrder.paymentStatus === "Refunded") {
                    verifiedOrder = currentOrder;
                    return;
                }

                if (
                    currentOrder.orderStatus === "Cancelled" &&
                    currentOrder.paymentStatus === "Pending"
                ) {
                    await creditWallet({
                        userId: req.user._id,
                        amount: currentOrder.totalAmount,
                        description: "Refund for cancelled Razorpay order",
                        orderId: currentOrder._id,
                        session
                    });

                    currentOrder.paymentStatus = "Refunded";

                    await currentOrder.save({ session });

                    verifiedOrder = currentOrder;
                    return;
                }                

                await decreaseStock(currentOrder, session);

                if (currentOrder.couponCode) {
                    const coupon = await Coupon.findOne({
                        code: currentOrder.couponCode
                    }).session(session);

                    if (!coupon) {
                        throw new Error("Coupon not found for this order");
                    }

                    const usage = await CouponUsage.findOneAndUpdate(
                        {
                            couponId: coupon._id,
                            userId: req.user._id,
                            orderId: currentOrder._id,
                            status: "Reserved"
                        },
                        {
                            $set: {
                                status: "Used"
                            }
                        },
                        {
                            new: true,
                            session
                        }
                    );

                    if (!usage) {
                        throw new Error("Coupon reservation not found");
                    }

                    const updatedCoupon = await Coupon.updateOne(
                        {
                            _id: coupon._id,
                            reservedCount: { $gte: 1 }
                        },
                        {
                            $inc: {
                                reservedCount: -1,
                                usedCount: 1
                            }
                        },
                        { session }
                    );

                    if (updatedCoupon.modifiedCount !== 1) {
                        throw new Error("Coupon reservation count update failed");
                    }
                }

                currentOrder.paymentStatus = "Paid";
                await currentOrder.save({ session });

                if (currentOrder.checkoutType === "Cart") {
                    const cartConditions = currentOrder.items.map(item => ({
                        productId: item.productId,
                        variantId: item.variantId
                    }));

                    await Cart.updateOne(
                        { userId: req.user._id },
                        {
                            $pull: {
                                items: {
                                    $or: cartConditions
                                }
                            }
                        },
                        { session }
                    );
                }

                verifiedOrder = currentOrder;
            });

        } catch (error) {
            if (error.message?.startsWith("Insufficient stock for")) {
                stockError = error;
            } else {
                throw error;
            }

        } finally {
            await session.endSession();
        }

        if (stockError) {
            const refundSession = await mongoose.startSession();

            let cancelledOrder;
            let fallbackResult = "cancelled";

            try {
                await refundSession.withTransaction(async () => {
                    const currentOrder = await Order.findOne({
                        _id: order._id,
                        userId: req.user._id,
                        paymentMethod: "Razorpay"
                    }).session(refundSession);

                    if (!currentOrder) {
                        throw new Error("Order not found");
                    }

                    if (currentOrder.paymentStatus === "Paid") {
                        fallbackResult = "paid";
                        cancelledOrder = currentOrder;
                        return;
                    }

                    if (currentOrder.paymentStatus === "Refunded") {
                        fallbackResult = "refunded";
                        cancelledOrder = currentOrder;
                        return;
                    }

                    if (currentOrder.paymentStatus !== "Pending") {
                        throw new Error("Order payment cannot be processed");
                    }

                    if (currentOrder.couponCode) {
                        const coupon = await Coupon.findOne({
                            code: currentOrder.couponCode
                        }).session(refundSession);

                        if (coupon) {
                            const usage = await CouponUsage.findOneAndDelete(
                                {
                                    couponId: coupon._id,
                                    userId: req.user._id,
                                    orderId: currentOrder._id,
                                    status: "Reserved"
                                },
                                { session: refundSession }
                            );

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
                                    { session: refundSession }
                                );

                                if (updatedCoupon.modifiedCount !== 1) {
                                    throw new Error("Coupon reservation count update failed");
                                }
                            }
                        }
                    }                    

                    await creditWallet({
                        userId: req.user._id,
                        amount: currentOrder.totalAmount,
                        description: "Wallet credit due to insufficient stock after Razorpay payment",
                        orderId: currentOrder._id,
                        session: refundSession
                    });

                    const cancelledAt = new Date();

                    currentOrder.paymentStatus = "Refunded";
                    currentOrder.orderStatus = "Cancelled";
                    currentOrder.cancellationReason =
                    "Insufficient stock after payment capture";
                    currentOrder.cancelledAt = cancelledAt;
                    currentOrder.cancelledBy = req.user._id;

                    currentOrder.items.forEach(item => {
                        item.itemStatus = "Cancelled";
                        item.cancellation.reason =
                            "Insufficient stock after payment capture";
                        item.cancellation.cancelledAt = cancelledAt;
                        item.cancellation.cancelledBy = req.user._id;
                    });

                    currentOrder.statusHistory.push({
                        status: "Cancelled",
                        changedBy: req.user._id,
                        reason: "Insufficient stock after payment capture"
                    });

                    await currentOrder.save({
                        session: refundSession
                    });

                    cancelledOrder = currentOrder;
                });

            } finally {
                await refundSession.endSession();
            }

            if (fallbackResult === "paid") {
                return res.status(200).json({
                    success: true,
                    message: "Payment already verified",
                    order: cancelledOrder
                });
            }

            if (fallbackResult === "refunded") {
                return res.status(200).json({
                    success: true,
                    message: "Payment amount has already been credited to your wallet",
                    order: cancelledOrder
                });
            }

            return res.status(200).json({
                success: true,
                message: "Stock unavailable. Your order has been cancelled and the payment amount has been credited to your wallet.",
                order: cancelledOrder
            });
        }

        if (
                verifiedOrder?.orderStatus === "Cancelled" &&
                verifiedOrder?.paymentStatus === "Refunded"
            ) {
                return res.status(200).json({
                    success: true,
                    message: "Order was already cancelled. Payment amount has been credited to your wallet.",
                    order: verifiedOrder
                });
            }

        return res.status(200).json({
            success: true,
            message: "Payment verified successfully",
            verifiedOrder
        });

    } catch (error) {
        next(error);
    }
};
