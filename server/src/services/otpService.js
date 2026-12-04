import { randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import Otp from '../models/otp.js';
import { sendOtpEmail } from './emailService.js';

export const issueOtp = async ({ email, purpose, userId = null }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const code = String(randomInt(0, 10_000)).padStart(4, '0');
  const otpHash = await bcrypt.hash(code, 12);
  const expiresAt = new Date(Date.now() + 3 * 60 * 1000);

  await Otp.deleteMany({
    email: normalizedEmail,
    purpose,
  });

  const otpRecord = await Otp.create({
    userId,
    email: normalizedEmail,
    otpHash,
    purpose,
    expiresAt,
  });

  try {
    await sendOtpEmail({
      to: normalizedEmail,
      otp: code,
      purpose,
    });
  } catch (error) {
    await Otp.deleteOne({ _id: otpRecord._id });
    throw error;
  }

  return { expiresAt };
};
const MAX_OTP_ATTEMPTS = 5;

const createOtpError = () => {
  const error = new Error('Invalid or expired verification code.');
  error.statusCode = 400;
  return error;
};

export const verifyOtp = async ({ email, code, purpose }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const otpRecord = await Otp.findOne({
    email: normalizedEmail,
    purpose,
    expiresAt: { $gt: new Date() },
  }).select('+otpHash');

  if (!otpRecord) {
    throw createOtpError();
  }

  const isMatch = await bcrypt.compare(String(code), otpRecord.otpHash);

  if (!isMatch) {
    otpRecord.attempts += 1;

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await otpRecord.deleteOne();
    } else {
      await otpRecord.save();
    }

    throw createOtpError();
  }

  await otpRecord.deleteOne();

  return {
    userId: otpRecord.userId,
    email: otpRecord.email,
    purpose: otpRecord.purpose,
  };
};