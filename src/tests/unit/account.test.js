const { deriveAccountNumber, isValidAccountNumber } = require('../../utils/account');

describe('Account-number utilities', () => {
  test('derives a 10-digit account number by removing the leading zero', () => {
    expect(deriveAccountNumber('09155802922')).toBe('9155802922');
    expect(deriveAccountNumber('08012345678')).toBe('8012345678');
    expect(deriveAccountNumber('07012345678')).toBe('7012345678');
  });

  test('is stable for the same normalised phone number', () => {
    const phone = '08100553962';
    expect(deriveAccountNumber(phone)).toBe(deriveAccountNumber(phone));
  });

  test('rejects unnormalised or invalid phone numbers', () => {
    expect(() => deriveAccountNumber('+2349155802922')).toThrow();
    expect(() => deriveAccountNumber('0915 580 2922')).toThrow();
    expect(() => deriveAccountNumber('0915580292')).toThrow();
    expect(() => deriveAccountNumber('0212345678')).toThrow();
    expect(() => deriveAccountNumber('')).toThrow();
  });

  test('validates account-number shape', () => {
    expect(isValidAccountNumber('9155802922')).toBe(true);
    expect(isValidAccountNumber('09155802922')).toBe(false);
    expect(isValidAccountNumber(9155802922)).toBe(false);
    expect(isValidAccountNumber('91558029AB')).toBe(false);
  });
});
