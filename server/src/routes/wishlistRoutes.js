import express from "express";
import {
    addToWishlist,
    getWishlist,
    removeFromWishlist
} from "../controllers/wishlistController.js";
import { protectUser } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/add", protectUser, addToWishlist);
router.get("/", protectUser, getWishlist);
router.delete("/remove", protectUser, removeFromWishlist);

export default router;