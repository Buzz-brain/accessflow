const { normalizeNigerianPhone } = require('./phone');

const ACCOUNT_NUMBER_PATTERN = /^\d{10}$/;

const isValidAccountNumber = (value) => typeof value === 'string' && ACCOUNT_NUMBER_PATTERN.test(value);

/**
 * Derives the AccessFlow account number from an already-normalised 11-digit
 * Nigerian phone number by removing the leading zero.
 */
const deriveAccountNumber = (phoneNumber) => {
  const normalized = typeof phoneNumber === 'string' ? phoneNumber.trim() : '';

  if (!/^0\d{10}$/.test(normalized) || normalizeNigerianPhone(normalized) !== normalized) {
    throw new Error('A validated, normalised 11-digit Nigerian phone number is required to derive an account number');
  }

  return normalized.slice(1);
};

module.exports = { ACCOUNT_NUMBER_PATTERN, isValidAccountNumber, deriveAccountNumber };
