import mongoose from "mongoose";

const offerSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            trim: true,
            default: ""
        },

        offerType: {
            type: String,
            enum: ["Product", "Category"],
            required: true
        },

        products: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product"
        }],

        categories: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "category"
        }],

        discountPercentage: {
            type: Number,
            required: true,
            min: 1,
            max: 100
        },

        startDate: {
            type: Date,
            required: true
        },

        endDate: {
            type: Date,
            required: true
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active"
        }
    },
    {
        timestamps: true
    }
);

const Offer = mongoose.model("Offer", offerSchema);

export default Offer;