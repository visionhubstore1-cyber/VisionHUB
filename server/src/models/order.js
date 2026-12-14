
import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true
    },
    variantId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    productName: {
        type: String,
        required: true
    },
    productImage: {
        type: String,
        required: true
    },    
    quantity: {
        type: Number,
        required: true,
        min: 1
    },
    price: {
        type: Number,
        required: true
    },
    originalPrice: {
        type: Number,  
        required: true
    },
    discountPercentage: {
        type: Number,
        default: 0
    },
    discountAmount: {
        type: Number,
        default: 0
    },
    finalPrice: {
        type: Number,
        required: true
    },
    appliedOffer: {
        offerId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },
        offerName: {
            type: String,
            default: null
        },
        offerType: {
            type: String,
            enum: ["Product", "Category", null],
            default: null
        },
        discountPercentage: {
            type: Number,
            default: 0
        }
    },
    total: {
        type: Number,
        required: true
    },
    itemStatus: {
        type: String,
        enum: [
            "Pending",
            "Confirmed",
            "Shipped",
            "Out for Delivery",
            "Delivered",
            "Cancelled",
            "Returned"
        ],
        default: "Pending"
    },
    cancellation: {
        reason: {
            type: String,
            default: null,
            trim: true
        },
        cancelledAt: {
            type: Date,
            default: null
        },
        cancelledBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        refundAmount: {
            type: Number,
            default: 0,
            min: 0
        }        
    },
    returnRequest: {
        status: {
            type: String,
            enum: [
                "Not Requested",
                "Requested",
                "Approved",
                "Rejected",
                "Returned"
            ],
            default: "Not Requested"
        },
        reason: {
            type: String,
            default: null,
            trim: true
        },
        requestedAt: {
            type: Date,
            default: null
        },
        reviewedAt: {
            type: Date,
            default: null
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        adminReason: {
            type: String,
            default: null,
            trim: true
        },
        completedAt: {
            type: Date,
            default: null
        },
        refundedAt: {
            type: Date,
            default: null
        },
        refundAmount: {
            type: Number,
            default: 0,
            min: 0
        }
        
    } 
       
});

const shippingAddressSchema = new mongoose.Schema({
    recipientName: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        required: true
    },
    addressLine: {
        type: String,
        required: true
    },
    city: {
        type: String,
        required: true
    },
    state: {
        type: String,
        required: true  
    },
    postalCode: {
        type: String,
        required: true
    },
    country: {
        type: String,
        default: "India"
    },
    addressType: {
        type: String,
        enum: ["Home", "Work", "Other"],
        default: "Home"
    }
}, { _id: false });
const statusHistorySchema = new mongoose.Schema({
    status: {
        type: String,
        enum: ["Pending", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled","Returned"],
        required: true
    },
    changedAt: {
        type: Date,
        default: Date.now
    },
    changedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    reason: {
        type: String,
        default: null
    }
});
const orderSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    idempotencyKey: {
        type: String,
        required: true
    },
    razorpayOrderId: {
        type: String,
        default: null
    },    
    items: {
        type: [orderItemSchema],
        required: true
    },
    shippingAddress: {
        type: shippingAddressSchema,
        required: true
    },
    subtotal: {
        type: Number,
        required: true
    },
    originalSubtotal: {
        type: Number,
        required: true
    },
    offerDiscount: {
        type: Number,
        default: 0
    }, 
    discount: {
        type: Number,
        default: 0
    },
    deliveryCharge: {
        type: Number,
        default: 0
    },
    totalAmount: {
        type: Number,
        required: true
    },
    couponCode: {
        type: String,
        default: null
    },
    paymentMethod: {
        type: String,
        enum: ["COD", "Razorpay", "Wallet"],
        required: true
    },    
    checkoutType: {
        type: String,
        enum: ["BuyNow", "Cart"],
        required: true
    },
    orderStatus: {
        type: String,
        enum: ["Pending", "Confirmed", "Shipped","Out for Delivery","Delivered", "Cancelled","Returned"],
        default: "Pending"
    },
    statusHistory: {
        type: [statusHistorySchema],
        default: []
    },
    cancellationReason: {
        type: String,
        default: null,
        trim: true
    },
    cancelledAt: {
        type: Date,
        default: null
    },
    cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },  
    returnRequest: {
        status: {
            type: String,
            enum: [
                "Not Requested",
                "Requested",
                "Approved",
                "Rejected",
                "Returned"
            ],
            default: "Not Requested"
        },
        reason: {
            type: String,
            default: null,
            trim: true
        },
        requestedAt: {
            type: Date,
            default: null
        },
        reviewedAt: {
            type: Date,
            default: null
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        adminReason: {
            type: String,
            default: null,
            trim: true
        },
        completedAt: {
            type: Date,
            default: null
        },
        refundedAt: {
            type: Date,
            default: null
        }
    },      
    paymentStatus: {
        type: String,
        enum: ["Pending", "Paid", "Failed", "Refunded"],
        default: "Pending"
    }
}, 
{
    timestamps: true
});

orderSchema.index(
    { userId: 1, idempotencyKey: 1 },
    {
        unique: true,
        partialFilterExpression: {
            idempotencyKey: { $type: "string" }
        }
    }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
