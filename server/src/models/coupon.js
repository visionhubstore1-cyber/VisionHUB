
import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            uppercase: true
        },
        campaign: {
            type: String,
            required: false,
            trim: true,
            default:''
        },
        discountType: {
            type: String,
            enum: ["Percentage", "Fixed"],
            required: true
        },
        discountValue: {
            type: Number,
            required: true,
            min: 1
        },
        minPurchase: {
            type: Number,
            default: 0
        },
        maxDiscount: {
            type: Number,
            default: null
        },
        startDate: {
            type: Date,
            required: true
        },
        expiryDate: {
            type: Date,
            required: true
        },
        usageLimit: {
            type: Number,
            default: null
        },
        usedCount: {
            type: Number,
            default: 0
        },
        reservedCount: {
            type: Number,
            default: 0,
            min: 0
        },
        isActive: {
            type: Boolean,
            default: true
        }
    },
         
    {
        timestamps: true
    }
);

const Coupon = mongoose.model("Coupon", couponSchema);

export default Coupon;
