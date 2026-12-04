import express from "express";
import { downloadInvoice } from "../controllers/invoiceController.js";
import { protectUser } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/:id", protectUser, downloadInvoice);

export default router;