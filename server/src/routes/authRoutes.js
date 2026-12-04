import { Router } from 'express';
import {
  registerUser,
  verifyRegistrationOtp,
  resendRegistrationOtp,
  loginUser,
  loginAdmin,
  googleAuth,
  getCurrentUser,
  updateProfile,
  changePassword,
  forgotPassword,
  verifyPasswordResetOtp,
  resetPassword,
  resendPasswordResetOtp,
  logoutUser,
  logoutAdmin,
  requestEmailChangeOtp,
  verifyEmailChangeOtp,
  getCurrentAdmin,
} from '../controllers/authController.js';
import {
  registerValidation,
  verifyRegistrationOtpValidation,
  resendRegistrationOtpValidation,
  loginValidation,
  changeEmailRequestValidation,
  changeEmailVerifyValidation,
} from '../middleware/authValidators.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  registerLimiter,
  otpVerifyLimiter,
  otpRequestLimiter,
  loginLimiter,
} from '../middleware/rateLimiters.js';

import { 
  protectUser,
  protectAnyUser,
  protectAdmin,
} from '../middleware/authMiddleware.js';

const router = Router();

router.post(
  '/register',
  registerLimiter,
  registerValidation,
  validateRequest,
  registerUser
);


router.post(
  '/login',
  loginLimiter,
  loginValidation,
  validateRequest,
  loginUser
);


router.post(
  '/admin/login',
  loginLimiter,
  loginValidation,
  validateRequest,
  loginAdmin
);

router.post(
  '/google',
  loginLimiter,
  googleAuth
);

router.post(
  '/verify-otp',
  otpVerifyLimiter,
  verifyRegistrationOtpValidation,
  validateRequest,
  verifyRegistrationOtp
);

router.post(
  '/resend-otp',
  otpRequestLimiter,
  resendRegistrationOtpValidation,
  validateRequest,
  resendRegistrationOtp,
  changeEmailRequestValidation,
  changeEmailVerifyValidation
);

router.post('/logout', logoutUser);

router.post('/admin/logout',logoutAdmin)

router.get('/me',protectUser, getCurrentUser);
router.get('/admin/me', protectAdmin, getCurrentAdmin);

router.put('/profile',protectUser,updateProfile)

router.post('/forgot-password', otpRequestLimiter, forgotPassword);

router.post('/resend-reset-otp',otpRequestLimiter,resendPasswordResetOtp)

router.post('/verify-reset-otp', otpVerifyLimiter, verifyPasswordResetOtp);

router.post('/reset-password', resetPassword);

router.put('/change-password', protectUser, changePassword);

router.post(
  '/change-email/request',
  protectUser,
  otpRequestLimiter,
  changeEmailRequestValidation,
  validateRequest,
  requestEmailChangeOtp
);

router.post(
  '/change-email/verify',
  protectUser,
  otpVerifyLimiter,
  changeEmailVerifyValidation,
  validateRequest,
  verifyEmailChangeOtp
);

export default router;