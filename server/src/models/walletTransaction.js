
import mongoose from "mongoose";

const walletTransactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orderItemId: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },    
    type: {
      type: String,
      enum: ["Credit", "Debit"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
  },
  { timestamps: true }
);

  walletTransactionSchema.index(
      { userId: 1, orderId: 1, type: 1, orderItemId: 1 },
      {
          unique: true,
          partialFilterExpression: {
              orderId: { $type: "objectId" },
              orderItemId: { $type: "objectId" }
          }
      }
  );

  walletTransactionSchema.index(
      { userId: 1, orderId: 1, type: 1 },
      {
          unique: true,
          partialFilterExpression: {
              orderId: { $type: "objectId" },
              orderItemId: null
          }
      }
  );  

const WalletTransaction = mongoose.model(
  "WalletTransaction",
  walletTransactionSchema
);

export default WalletTransaction;
