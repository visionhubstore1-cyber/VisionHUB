
import { Router } from 'express';
import {
  getUsers,
  toggleUserBlock,
  getAdminProfile,
  updateAdminProfile,
  uploadAdminProfileImage,
  getDashboardSummary,
  getDashboardSales,
  getRecentOrders,
  getDashboardLowStock
  
} from '../controllers/adminController.js';
import {
  protectAdmin
} from '../middleware/authMiddleware.js';


import upload from '../middleware/uploadMiddleware.js';

const router = Router();

router.get('/users', protectAdmin, getUsers);

router.get('/profile', protectAdmin, getAdminProfile);

router.put('/profile', protectAdmin, updateAdminProfile);

router.put('/profile/image',protectAdmin,upload.single('profileImage'),uploadAdminProfileImage);

router.patch('/users/:userId/block', protectAdmin, toggleUserBlock);



router.get('/dashboard/summary', protectAdmin, getDashboardSummary);
router.get('/dashboard/sales', protectAdmin, getDashboardSales);
router.get('/dashboard/recent-orders', protectAdmin, getRecentOrders);
router.get('/dashboard/low-stock', protectAdmin, getDashboardLowStock);

export default router;
