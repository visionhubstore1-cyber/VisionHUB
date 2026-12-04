import { body } from 'express-validator';

export const registerValidation = [
  body('name')
    .isString()
    .withMessage('Name must be text')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .bail()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters')
    .bail()
    .matches(/^[A-Za-z ]+$/)
    .withMessage('Name can contain only letters and spaces'),

  body('email')
    .isString()
    .withMessage('Email must be text')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .bail()
    .isEmail()
    .withMessage('Enter a valid email')
    .normalizeEmail(),

  body('phone')
  .optional({ values: 'falsy' })
  .trim()
  .matches(/^[6-9][0-9]{9}$/)
  .withMessage('Please enter a valid phone number.'),

  body('password')
    .isString()
    .withMessage('Password must be text')
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .bail()
    .matches(/^\S+$/)
    .withMessage('Password must not contain spaces'),
];
export const verifyRegistrationOtpValidation = [
  body('email')
    .isString()
    .withMessage('Email must be text')
    .bail()
    .trim()
    .isEmail()
    .withMessage('Enter a valid email')
    .normalizeEmail(),

  body('code')
    .isString()
    .withMessage('Verification code must be text')
    .bail()
    .matches(/^\d{4}$/)
    .withMessage('Verification code must be exactly 4 digits'),
];
export const resendRegistrationOtpValidation = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address.'),
];
export const loginValidation = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address.'),

  body('password')
    .notEmpty()
    .withMessage('Password is required.'),
];                                              


export const changeEmailRequestValidation = [
  body('email')
    .isString()
    .withMessage('Email must be text.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Email is required.')
    .bail()
    .isEmail()
    .withMessage('Enter a valid email address.')
    .bail()
    .custom(async (email) => {
      const dns = await import('node:dns/promises');
      const domain = email.split('@')[1];

      try {
        const records = await dns.resolveMx(domain);

        if (!records || records.length === 0) {
          throw new Error();
        }

        return true;
      } catch {
        throw new Error('Email domain does not exist or cannot receive emails.');
      }
    })
    .normalizeEmail(),
];

export const changeEmailVerifyValidation = [
  body('email')
    .isString()
    .withMessage('Email must be text.')
    .bail()
    .trim()
    .isEmail()
    .withMessage('Enter a valid email address.')
    .normalizeEmail(),

  body('code')
    .isString()
    .withMessage('Verification code must be text.')
    .bail()
    .matches(/^\d{4}$/)
    .withMessage('Verification code must be exactly 4 digits.'),
];