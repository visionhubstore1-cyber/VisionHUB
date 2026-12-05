import { Router } from "express";

import {
    addProduct,
    getProducts,
    getAdminProducts,
    getProductById,
    getAdminProductById,
    updateProduct,
    deleteProduct
} from "../controllers/productController.js";

import upload from '../middleware/uploadMiddleware.js'
import { protectAdmin } from "../middleware/authMiddleware.js";


const router = Router();

router.post('/',protectAdmin,upload.array('images',4),addProduct)

router.get('/admin', protectAdmin, getAdminProducts);

router.get('/admin/:id', protectAdmin, getAdminProductById);

router.get('/',  getProducts);

router.get('/:id',getProductById);

router.put('/:id', protectAdmin, upload.array('images', 4), updateProduct);

router.delete('/:id', protectAdmin, deleteProduct);

export default router;