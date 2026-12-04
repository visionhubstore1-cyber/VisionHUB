
import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true
    },

    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
        required: true
    },

    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },

    comment: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 500
    },

    status: {
        type: String,
        enum: ["Pending", "Visible", "Hidden"],
        default: "Pending"
    }

}, {
    timestamps: true
});

reviewSchema.index(
    { userId: 1, productId: 1, orderId: 1 },
    { unique: true }
);

const Review = mongoose.model("Review", reviewSchema);

export default Review;

