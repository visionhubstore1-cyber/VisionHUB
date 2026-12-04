import express from "express";
import {
    addToCart,
    getCart,
    updateCartQuantity,
    removeFromCart
} from "../controllers/cartController.js";

import { protectUser } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/add", protectUser, addToCart);
router.get("/", protectUser, getCart);
router.put("/update", protectUser, updateCartQuantity);
router.delete("/remove", protectUser, removeFromCart);

export default router;