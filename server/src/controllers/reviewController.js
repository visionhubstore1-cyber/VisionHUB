
import mongoose from "mongoose";
import Order from "../models/order.js";
import Review from "../models/Review.js";

export const createReview = async (req, res, next) => {
    try {
        const { orderId, productId, rating, comment } = req.body;

        if (
            !mongoose.Types.ObjectId.isValid(orderId) ||
            !mongoose.Types.ObjectId.isValid(productId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid order or product ID"
            });
        }

        if (
            !Number.isInteger(rating) ||
            rating < 1 ||
            rating > 5
        ) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5"
            });
        }

        if (
            typeof comment !== "string" ||
            comment.trim().length < 3 ||
            comment.trim().length > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "Review must contain 3 to 500 characters"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            userId: req.user._id,
            items: {
                $elemMatch: {
                    productId,
                    itemStatus: "Delivered"
                }
            }
        });

        if (!order) {
            return res.status(403).json({
                success: false,
                message: "You can review this product only after delivery"
            });
        }

        const existingReview = await Review.findOne({
            userId: req.user._id,
            productId,
            orderId
        });

        if (existingReview) {
            return res.status(409).json({
                success: false,
                message: "You have already reviewed this product"
            });
        }

        const review = await Review.create({
            userId: req.user._id,
            productId,
            orderId,
            rating,
            comment: comment.trim()
        });

        return res.status(201).json({
            success: true,
            message: "Review submitted successfully",
            review
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already reviewed this product"
            });
        }

        next(error);
    }
};

export const updateReview = async (req, res, next) => {
    try {
        const { reviewId } = req.params;
        const { rating, comment } = req.body;

        if (!mongoose.Types.ObjectId.isValid(reviewId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid review ID"
            });
        }

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5"
            });
        }

        if (
            typeof comment !== "string" ||
            comment.trim().length < 3 ||
            comment.trim().length > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "Review must contain 3 to 500 characters"
            });
        }

        const review = await Review.findOne({
            _id: reviewId,
            userId: req.user._id
        });

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found"
            });
        }

        const deliveredOrder = await Order.findOne({
            _id: review.orderId,
            userId: req.user._id,
            items: {
                $elemMatch: {
                    productId: review.productId,
                    itemStatus: "Delivered"
                }
            }
        });

        if (!deliveredOrder) {
            return res.status(403).json({
                success: false,
                message: "You can edit this review only after delivery"
            });
        }

        review.rating = rating;
        review.comment = comment.trim();

        await review.save();

        return res.status(200).json({
            success: true,
            message: "Review updated successfully",
            review
        });

    } catch (error) {
        next(error);
    }
};


export const getProductReviews = async (req, res, next) => {
    try {
        const { productId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const page = Math.max(Number.parseInt(req.query.page) || 1, 1);
        const limit = 2;
        const skip = (page - 1) * limit;

        const totalReviews = await Review.countDocuments({
            productId,
            status: "Visible"
        });

        const reviews = await Review.find({
            productId,
            status: "Visible"
        })
            .select("rating comment createdAt")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const ratingData = await Review.aggregate([
            {
                $match: {
                    productId: new mongoose.Types.ObjectId(productId),
                    status: "Visible"
                }
            },
            {
                $group: {
                    _id: null,
                    averageRating: { $avg: "$rating" },
                    totalReviews: { $sum: 1 }
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            reviews,
            averageRating: ratingData[0]?.averageRating || 0,
            totalReviews,
            currentPage: page,
            totalPages: Math.ceil(totalReviews / limit)
        });

    } catch (error) {
        next(error);
    }
};

export const getMyProductReview = async (req, res, next) => {
    try {
        const { productId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const deliveredOrder = await Order.findOne({
            userId: req.user._id,
            items: {
                $elemMatch: {
                    productId,
                    itemStatus: "Delivered"
                }
            }
        });

        const myReview = await Review.findOne({
            userId: req.user._id,
            productId
        });

        return res.status(200).json({
            success: true,
            canReview: Boolean(deliveredOrder),
            orderId: deliveredOrder?._id || null,
            myReview
        });

    } catch (error) {
        next(error);
    }
};

export const getAllReviews = async (req, res, next) => {
    try {
        const reviews = await Review.find()
            .populate("productId")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            reviews
        });

    } catch (error) {
        next(error);
    }
};

export const updateReviewStatus = async (req, res, next) => {
    try {
        const { reviewId } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(reviewId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid review ID"
            });
        }

        if (!["Visible", "Hidden"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid review status"
            });
        }

        const review = await Review.findByIdAndUpdate(
            reviewId,
            { status },
            { new: true, runValidators: true }
        );

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Review status updated successfully",
            review
        });

    } catch (error) {
        next(error);
    }
};

export const deleteReview = async (req, res, next) => {
    try {
        const { reviewId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(reviewId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid review ID"
            });
        }

        const review = await Review.findByIdAndDelete(reviewId);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Review deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};