import mongoose from "mongoose";
import Cart from "../models/cart.js";
import Product from "../models/products.js";
import Wishlist from "../models/wishlist.js";
import Offer from "../models/offer.js";
import calculateOfferPrice from "../utils/calculateOfferPrice.js";

export const addToCart = async (req, res, next) => {
    try {
        if (req.user.role !== "user") {
            return res.status(403).json({
                message: "User access only"
            });
        }

        const { productId, variantId, quantity = 1 } = req.body;

        if (
            !mongoose.Types.ObjectId.isValid(productId) ||
            !mongoose.Types.ObjectId.isValid(variantId)
        ) {
            return res.status(400).json({
                message: "Invalid product or variant ID"
            });
        }

        if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
            return res.status(400).json({
                message: "Invalid quantity"
            });
        }

        const product = await Product.findOne({
            _id: productId,
            isPublished: true,
            isDeleted: false
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found or unavailable"
            });
        }

        const variant = product.variants.id(variantId);

        if (!variant || !variant.isActive) {
            return res.status(404).json({
                message: "Product variant is unavailable"
            });
        }

        let cart = await Cart.findOne({
            userId: req.user._id
        });

        if (!cart) {
            cart = new Cart({
                userId: req.user._id,
                items: []
            });
        }

        const existingItem = cart.items.find(
            item =>
                item.productId.toString() === productId &&
                item.variantId.toString() === variantId
        );

        const newQuantity = existingItem
            ? existingItem.quantity + Number(quantity)
            : Number(quantity);

        if (newQuantity > variant.stock) {
            return res.status(400).json({
                message: `Only ${variant.stock} items are available`
            });
        }

        if (existingItem) {
            existingItem.quantity = newQuantity;
        } else {
            cart.items.push({
                productId,
                variantId,
                quantity: Number(quantity)
            });
        }

        await cart.save();

        await Wishlist.updateOne(
            { userId: req.user._id },
            { $pull: { products: productId } }
        );

        return res.status(200).json({
            message: "Product added to cart successfully",
            cart
        });

    } catch (error) {
        next(error);
    }
};


export const getCart = async (req, res, next) => {
    try {
        if (req.user.role !== "user") {
            return res.status(403).json({
                message: "User access only"
            });
        }

        const cart = await Cart.findOne({
            userId: req.user._id
        }).populate({
            path: "items.productId",
            select: "name description images variants categoryId isPublished isDeleted"
        });

        if (!cart) {
            return res.status(200).json({
                message: "Cart is empty",
                cart: {
                    items: []
                },
                totalItems: 0,
                totalAmount: 0
            });
        }

        const productIds = cart.items
            .map(item => item.productId?._id)
            .filter(Boolean);

        const categoryIds = [
            ...new Set(
                cart.items
                    .map(item => item.productId?.categoryId?.toString())
                    .filter(Boolean)
            )
        ];

        const currentDate = new Date();

        let offers = [];

        if (productIds.length > 0) {
            offers = await Offer.find({
                status: "Active",
                startDate: { $lte: currentDate },
                endDate: { $gte: currentDate },
                $or: [
                    {
                        offerType: "Product",
                        products: { $in: productIds }
                    },
                    {
                        offerType: "Category",
                        categories: { $in: categoryIds }
                    }
                ]
            }).lean();
        }

        const items = cart.items.map(item => {
            const product = item.productId;

            if (!product) {
                return null;
            }

            const variant = product.variants.id(item.variantId);

            if (!variant) {
                return null;
            }

            const applicableOffers = offers.filter(offer => {
                const productMatch =
                    offer.offerType === "Product" &&
                    offer.products.some(
                        id => id.toString() === product._id.toString()
                    );

                const categoryMatch =
                    offer.offerType === "Category" &&
                    offer.categories.some(
                        id => id.toString() === product.categoryId?.toString()
                    );

                return productMatch || categoryMatch;
            });

            const priceDetails = calculateOfferPrice(
                variant.price,
                applicableOffers
            );

            const itemTotal = priceDetails.finalPrice * item.quantity;

            return {
                productId: product._id,
                variantId: variant._id,
                name: product.name,
                description: product.description,
                image: product.images[0] || null,
                price: variant.price,
                originalPrice: variant.originalPrice,
                discountPercentage: priceDetails.discountPercentage,
                discountAmount: priceDetails.discountAmount,
                finalPrice: priceDetails.finalPrice,
                appliedOffer: priceDetails.appliedOffer,
                stock: variant.stock,
                quantity: item.quantity,
                itemTotal,
                isAvailable:
                    product.isPublished &&
                    !product.isDeleted &&
                    variant.isActive &&
                    variant.stock >= item.quantity
            };
        }).filter(Boolean);

        const totalItems = items.reduce(
            (total, item) => total + item.quantity,
            0
        );

        const totalAmount = items.reduce(
            (total, item) => total + item.itemTotal,
            0
        );

        return res.status(200).json({
            message: "Cart fetched successfully",
            cart: {
                _id: cart._id,
                items
            },
            totalItems,
            totalAmount
        });

    } catch (error) {
        next(error);
    }
};

export const updateCartQuantity = async (req, res, next) => {
    try {
        if (req.user.role !== "user") {
            return res.status(403).json({
                message: "User access only"
            });
        }

        const { productId, variantId, quantity } = req.body;

        if (
            !mongoose.Types.ObjectId.isValid(productId) ||
            !mongoose.Types.ObjectId.isValid(variantId)
        ) {
            return res.status(400).json({
                message: "Invalid product or variant ID"
            });
        }

        if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
            return res.status(400).json({
                message: "Invalid quantity"
            });
        }

        const cart = await Cart.findOne({
            userId: req.user._id
        });

        if (!cart) {
            return res.status(404).json({
                message: "Cart not found"
            });
        }

        const item = cart.items.find(
            item =>
                item.productId.toString() === productId &&
                item.variantId.toString() === variantId
        );

        if (!item) {
            return res.status(404).json({
                message: "Cart item not found"
            });
        }

        const product = await Product.findOne({
            _id: productId,
            isPublished: true,
            isDeleted: false
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found or unavailable"
            });
        }

        const variant = product.variants.id(variantId);

        if (!variant || !variant.isActive) {
            return res.status(404).json({
                message: "Product variant is unavailable"
            });
        }

        if (Number(quantity) > variant.stock) {
            return res.status(400).json({
                message: `Only ${variant.stock} items are available`
            });
        }

        item.quantity = Number(quantity);

        await cart.save();

        return res.status(200).json({
            message: "Cart quantity updated successfully",
            cart
        });

    } catch (error) {
        next(error);
    }
};

export const removeFromCart = async (req, res, next) => {
    try {
        if (req.user.role !== "user") {
            return res.status(403).json({
                message: "User access only"
            });
        }

        const { productId, variantId } = req.body;

        if (
            !mongoose.Types.ObjectId.isValid(productId) ||
            !mongoose.Types.ObjectId.isValid(variantId)
        ) {
            return res.status(400).json({
                message: "Invalid product or variant ID"
            });
        }

        const cart = await Cart.findOne({
            userId: req.user._id
        });

        if (!cart) {
            return res.status(404).json({
                message: "Cart not found"
            });
        }

        const itemIndex = cart.items.findIndex(
            item =>
                item.productId.toString() === productId &&
                item.variantId.toString() === variantId
        );

        if (itemIndex === -1) {
            return res.status(404).json({
                message: "Cart item not found"
            });
        }

        cart.items.splice(itemIndex, 1);

        await cart.save();

        return res.status(200).json({
            message: "Product removed from cart successfully",
            cart
        });

    } catch (error) {
        next(error);
    }
};