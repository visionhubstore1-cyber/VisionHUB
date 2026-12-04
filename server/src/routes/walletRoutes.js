import express from "express";
import {
  getWallet,
  getWalletTransactions,
} from "../controllers/walletController.js";
import { protectUser } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protectUser, getWallet);
router.get("/transactions", protectUser, getWalletTransactions);

export default router;