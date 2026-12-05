const crypto = require('crypto');

const generateReference = (prefix = 'AF') => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${date}-${random}`;
};

module.exports = { generateReference };
