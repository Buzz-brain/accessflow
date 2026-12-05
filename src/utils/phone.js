// Shared Nigerian phone-number sanitisation and validation.
// Sanitisation prepares a value for validation; validation decides whether it is acceptable.

const FORMATTING_CHARACTERS = /[\s\-().]/g;

// Maintainable list of Nigerian mobile prefixes (after the leading national 0).
// Landline prefixes such as 01 and 02 are deliberately excluded.
const NIGERIAN_MOBILE_PREFIXES = Object.freeze(['70', '71', '80', '81', '90', '91']);

const MOBILE_NUMBER_PATTERN = /^0(?:70|71|80|81|90|91)\d{8}$/;

/**
 * Removes only permitted formatting characters (spaces, hyphens, brackets, dots).
 * Alphabetic characters and unexpected symbols are intentionally left in place so
 * that validation can reject them instead of silently stripping meaningful input.
 */
const sanitizePhone = (input) => {
  if (typeof input !== 'string') return '';
  return input.replace(FORMATTING_CHARACTERS, '').trim();
};

/**
 * Normalises a Nigerian mobile number to the local 11-digit format.
 * Returns null when the value cannot safely be normalised.
 */
const normalizeNigerianPhone = (input) => {
  const sanitized = sanitizePhone(input);
  if (!sanitized) return null;

  // Only digits with an optional single leading '+'.
  if (!/^\+?\d+$/.test(sanitized)) return null;

  let candidate;

  if (sanitized.startsWith('+234')) {
    const national = sanitized.slice(4);
    if (!/^\d{10}$/.test(national)) return null;
    candidate = `0${national}`;
  } else if (sanitized.startsWith('+')) {
    // Unsupported international country code.
    return null;
  } else if (sanitized.startsWith('234')) {
    const national = sanitized.slice(3);
    if (!/^\d{10}$/.test(national)) return null;
    candidate = `0${national}`;
  } else if (/^\d{11}$/.test(sanitized)) {
    if (!sanitized.startsWith('0')) return null;
    candidate = sanitized;
  } else if (/^\d{10}$/.test(sanitized)) {
    candidate = `0${sanitized}`;
  } else {
    return null;
  }

  return MOBILE_NUMBER_PATTERN.test(candidate) ? candidate : null;
};

const isValidNigerianPhone = (input) => normalizeNigerianPhone(input) !== null;

module.exports = {
  FORMATTING_CHARACTERS,
  NIGERIAN_MOBILE_PREFIXES,
  MOBILE_NUMBER_PATTERN,
  sanitizePhone,
  normalizeNigerianPhone,
  isValidNigerianPhone
};
