import Wishlist from "../models/wishlist.js";
import Cart from "../models/cart.js";
import Product from "../models/products.js";

export const addToWishlist = async (req, res, next) => {
    try {
        const { productId } = req.body;
        const userId = req.user._id;

        const product = await Product.findOne({
            _id: productId,
            isDeleted: false,
            isPublished: true
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        const cart = await Cart.findOne({
            userId,
            "items.productId": productId
        });

        if (cart) {
            return res.status(400).json({
                message: "Product already exists in cart"
            });
        }

        let wishlist = await Wishlist.findOne({ userId });

        if (!wishlist) {
            wishlist = new Wishlist({
                userId,
                products: [productId]
            });
        } else {
            if (wishlist.products.some(id => id.toString() === productId)) {
                return res.status(400).json({
                    message: "Product already exists in wishlist"
                });
            }

            wishlist.products.push(productId);
        }

        await wishlist.save();

        return res.status(200).json({
            message: "Product added to wishlist successfully",
            wishlist
        });

    } catch (error) {
        next(error);
    }
};

export const getWishlist = async (req, res, next) => {
    try {
        const wishlist = await Wishlist.findOne({
            userId: req.user._id,
        }).populate({
            path:"products",
            select:"name description images varient",
            match:{isDeleted:false}
        });

        return res.status(200).json({
            wishlist
        });

    } catch (error) {
        next(error);
    }
};

export const removeFromWishlist = async (req, res, next) => {
    try {
        const { productId } = req.body;

        const wishlist = await Wishlist.findOne({
            userId: req.user._id
        });

        if (!wishlist) {
            return res.status(404).json({
                message: "Wishlist not found"
            });
        }

        wishlist.products = wishlist.products.filter(
            id => id.toString() !== productId
        );

        await wishlist.save();

        return res.status(200).json({
            message: "Product removed from wishlist",
            wishlist
        });

    } catch (error) {
        next(error);
    }
};