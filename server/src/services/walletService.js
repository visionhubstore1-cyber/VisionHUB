
import User from "../models/user.js";
import WalletTransaction from "../models/walletTransaction.js";

export const debitWallet = async ({
  userId,
  amount,
  description,
  orderId,
  session,
}) => {
  if (!session || !session.inTransaction()) {
    throw new Error("Active database transaction is required");
  }

  if (!amount || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid wallet debit amount");
  }

  const transactionAmount = Math.round(amount * 100) / 100;

  const user = await User.findOneAndUpdate(
    {
      _id: userId,
      walletBalance: { $gte: transactionAmount },
    },
    {
      $inc: { walletBalance: -transactionAmount },
    },
    {
      new: true,
      session,
    }
  );

  if (!user) {
    throw new Error("Insufficient wallet balance or user not found");
  }

  await WalletTransaction.create(
    [
      {
        userId,
        type: "Debit",
        amount: transactionAmount,
        description,
        orderId,
      },
    ],
    { session }
  );

  return user.walletBalance;
};

export const creditWallet = async ({
  userId,
  amount,
  description,
  orderId,
  session,
  orderItemId
}) => {
  if (!session || !session.inTransaction()) {
    throw new Error("Active database transaction is required");
  }

  if (!amount || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid wallet credit amount");
  }

  const transactionAmount = Math.round(amount * 100) / 100;

  const user = await User.findByIdAndUpdate(
    userId,
    {
      $inc: { walletBalance: transactionAmount },
    },
    {
      new: true,
      session,
    }
  );

  if (!user) {
    throw new Error("User not found");
  }

  await WalletTransaction.create(
    [
      {
        userId,
        type: "Credit",
        amount: transactionAmount,
        description,
        orderId,
        orderItemId
      },
    ],
    { session }
  );

  return user.walletBalance;
};
