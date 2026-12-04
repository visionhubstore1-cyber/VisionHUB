import { Router } from "express";
import {
    addCategory,
    getAllCategories,
    getSingleCategory,
    updateCategory,
    deleteCategory
} from "../controllers/categoryController.js"

const router=Router();
import { protectAdmin } from '../middleware/authMiddleware.js';

router.post('/', protectAdmin,addCategory)

router.get('/',getAllCategories)

router.get('/:id',protectAdmin,getSingleCategory)

router.put('/:id',protectAdmin,updateCategory)

router.delete("/:id",protectAdmin,deleteCategory)

export default router;