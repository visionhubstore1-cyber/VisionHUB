import { body } from 'express-validator';

export const addressValidation = [
  body('recipientName')
    .isString()
    .withMessage('Recipient name must be text.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Recipient name is required.')
    .bail()
    .isLength({ min: 2, max: 80 })
    .withMessage('Recipient name must be between 2 and 80 characters.')
    .bail()
    .matches(/^[A-Za-z ]+$/)
    .withMessage('Enter a valid recipient name.'),

  body('phone')
    .isString()
    .withMessage('Phone number must be text.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Phone number is required.')
    .bail()
    .matches(/^[6-9][0-9]{9}$/)
    .withMessage('Enter a valid 10-digit mobile number.'),

  body('addressLine')
    .isString()
    .withMessage('Address must be text.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Address is required.')
    .bail()
    .isLength({ min: 5, max: 200 })
    .withMessage('Address must be between 5 and 200 characters.')
    .bail()
    .matches(/^[A-Za-z0-9\s,./#-]+$/)
    .withMessage('Enter a valid address.'),

  body('city')
    .isString()
    .withMessage('City must be text.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('City is required.')
    .bail()
    .isLength({ min: 2, max: 60 })
    .withMessage('City must be between 2 and 60 characters.')
    .bail()
    .matches(/^[A-Za-z ]+$/)
    .withMessage('Enter a valid city name.'),

  body('state')
    .isString()
    .withMessage('State must be text.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('State is required.')
    .bail()
    .isLength({ min: 2, max: 60 })
    .withMessage('State must be between 2 and 60 characters.')
    .bail()
    .matches(/^[A-Za-z ]+$/)
    .withMessage('Enter a valid state name.'),

  body('postalCode')
    .isString()
    .withMessage('PIN code must be text.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('PIN code is required.')
    .bail()
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Enter a valid 6-digit PIN code.'),

  body('country')
    .isString()
    .withMessage('Country must be text.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Country is required.'),

  body('addressType')
    .optional()
    .isIn(['Home', 'Work', 'Other'])
    .withMessage('Select a valid address type.'),

  body('isDefault')
    .optional()
    .isBoolean()
    .withMessage('Default address value must be true or false.'),
];
