import { Router } from "express";

import {
    createOffer,
    getOffers,
    updateOffer,
    deleteOffer,
    getSingleOffer 
} from "../controllers/offerController.js";

import { protectAdmin } from "../middleware/authMiddleware.js";

const router=Router();

router.post('/',protectAdmin,createOffer)

router.get('/',protectAdmin,getOffers)

router.put('/:id',protectAdmin,updateOffer)

router.delete('/:id',protectAdmin,deleteOffer)

router.get('/:id',protectAdmin,getSingleOffer)

export default router