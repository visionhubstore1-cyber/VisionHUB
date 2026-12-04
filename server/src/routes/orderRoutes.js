import express from "express";

import {
    createOrder,
    getMyOrders,
    getOrderDetails,
    getAllOrders,
    getAdminOrderDetails,
    updateOrderStatus,
    cancelOrder,
    requestOrderReturn,
    getAllReturnRequests,
    updateReturnStatus
} from "../controllers/orderController.js";

import { protectUser ,protectAdmin} from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/create", protectUser, createOrder);

router.get("/my-orders", protectUser, getMyOrders);

router.get('/my-orders/:id',protectUser,getOrderDetails)

router.get('/admin/orders/all' ,protectAdmin,getAllOrders)

router.get('/admin/orders/:id',protectAdmin,getAdminOrderDetails)

router.put('/admin/orders/:id/status',protectAdmin,updateOrderStatus)

router.put('/my-orders/:id/cancel', protectUser, cancelOrder);

router.put("/my-orders/:id/return",protectUser,requestOrderReturn);

router.get("/admin/returns",protectAdmin,getAllReturnRequests);

router.put("/admin/returns/:id/returnStatus",protectAdmin,updateReturnStatus);

export default router;  
