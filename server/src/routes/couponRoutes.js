import { Router } from "express";
import { protectAdmin,protectUser } from "../middleware/authMiddleware.js";
import {
    createCoupon,
    getCoupons,
    updateCoupon,
    deleteCoupon,
    validateCoupon,
    getAvailableCoupons

} from "../controllers/couponController.js"

const router= Router();

router.post('/validate',protectUser,validateCoupon)



router.post('/',protectAdmin,createCoupon)

router.get("/",protectAdmin,getCoupons)

router.put('/:id',protectAdmin,updateCoupon)

router.delete('/:id',protectAdmin,deleteCoupon)

router.get('/available', protectUser, getAvailableCoupons);


export default router;