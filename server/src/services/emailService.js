import nodemailer from 'nodemailer';

const emailSubjects = {
  registration: 'Verify your VisionHUB email',
  'password-reset': 'Reset your VisionHUB password',
  'email-change': 'Verify your new VisionHUB email',
};

const createTransporter = () => {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error('Email SMTP settings are missing from .env');
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
};

export const sendOtpEmail = async ({ to, otp, purpose }) => {
  const transporter = createTransporter();

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: emailSubjects[purpose] || emailSubjects.registration,
    text: `Your VisionHUB verification code is ${otp}. It expires in 3 minutes. Do not share this code.`,
  });
};