import express from "express";
import {
    createReview,
    getProductReviews,
    getMyProductReview,
    updateReview,
    getAllReviews,
    updateReviewStatus,
    deleteReview
} from "../controllers/reviewController.js";
import { protectUser,protectAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protectUser, createReview);

router.get("/product/:productId", getProductReviews);

router.get("/product/:productId/my-review", protectUser, getMyProductReview);

router.put("/:reviewId", protectUser, updateReview);

router.get("/admin", protectAdmin, getAllReviews);

router.patch("/admin/:reviewId/status", protectAdmin, updateReviewStatus);

router.delete("/admin/:reviewId", protectAdmin, deleteReview);

export default router;