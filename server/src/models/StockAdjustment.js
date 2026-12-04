
import mongoose from "mongoose";

const stockAdjustmentSchema = new mongoose.Schema({
    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
        required: true
    },
    orderItemId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true
    },
    variantId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1
    },
    action: {
        type: String,
        enum: ["DECREASE", "CANCEL_RESTORE", "RETURN_RESTORE"],
        required: true
    }
}, {
    timestamps: true
});

stockAdjustmentSchema.index(
    { orderId: 1, orderItemId: 1, action: 1 },
    { unique: true }
);

const StockAdjustment = mongoose.model(
    "StockAdjustment",
    stockAdjustmentSchema
);

export default StockAdjustment;
