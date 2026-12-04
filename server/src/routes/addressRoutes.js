import { Router } from 'express';

import {
  addAddress,
  getAddresses,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from '../controllers/addressController.js';

import { addressValidation } from '../middleware/addressValidators.js';

import { protectUser } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', protectUser, addressValidation,addAddress);

router.get('/', protectUser, getAddresses);

router.put('/:addressId', protectUser,addressValidation, updateAddress);

router.delete('/:addressId', protectUser, deleteAddress);

router.patch('/:addressId/default', protectUser, setDefaultAddress);

export default router;