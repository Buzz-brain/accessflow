const { body } = require('express-validator');
const { isValidNigerianPhone, normalizeNigerianPhone } = require('../utils/phone');

const register = [
  body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('fullName must be between 2 and 100 characters'),
  body('email').isEmail().withMessage('email must be a valid email address').normalizeEmail(),
  body('phoneNumber')
    .trim()
    .custom((value) => {
      if (!isValidNigerianPhone(value)) {
        throw new Error('phoneNumber must be a valid Nigerian mobile number');
      }
      return true;
    })
    .customSanitizer((value) => normalizeNigerianPhone(value)),
  body('username')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .toLowerCase()
    .matches(/^[a-z0-9_]{3,30}$/)
    .withMessage('username must be 3-30 characters using letters, numbers or underscore'),
  body('password')
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage('password must be between 8 and 128 characters')
    .matches(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .withMessage('password must contain at least one letter and one number'),
  body('transactionPin')
    .isString()
    .matches(/^\d{4}$/)
    .withMessage('transactionPin must be exactly 4 digits')
];

const login = [
  body('identifier')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('identifier must be a phone number or username')
    .isLength({ min: 3, max: 100 })
    .withMessage('identifier must be a phone number or username'),
  body('password').notEmpty().withMessage('password is required')
];

const setTransactionPinRules = [
  body('password').isString().isLength({ min: 8, max: 128 }).withMessage('password must be between 8 and 128 characters'),
  body('transactionPin')
    .isString()
    .matches(/^\d{4}$/)
    .withMessage('transactionPin must be exactly 4 digits')
];

module.exports = { register, login, setTransactionPin: setTransactionPinRules };
