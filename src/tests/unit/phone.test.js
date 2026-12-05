const {
  sanitizePhone,
  normalizeNigerianPhone,
  isValidNigerianPhone
} = require('../../utils/phone');

describe('Nigerian phone utilities', () => {
  test.each([
    ['091 5580 2922', '09155802922'],
    ['091-5580-2922', '09155802922'],
    ['(091) 5580.2922', '09155802922'],
    ['+2349155802922', '09155802922'],
    ['2349155802922', '09155802922'],
    ['9155802922', '09155802922'],
    ['08012345678', '08012345678'],
    ['07012345678', '07012345678'],
    ['07112345678', '07112345678'],
    ['09012345678', '09012345678']
  ])('normalises %s to %s', (input, expected) => {
    expect(normalizeNigerianPhone(input)).toBe(expected);
    expect(isValidNigerianPhone(input)).toBe(true);
  });

  test.each([
    ['+44 7700 900123'],
    ['+1 555 010 9999'],
    ['08012ABC678'],
    ['0915580292'],
    ['091558029221'],
    ['0812345678'],
    ['0212345678'],
    ['0234567890'],
    ['09155802922!'],
    [''],
    [null],
    [undefined]
  ])('rejects %s', (input) => {
    expect(normalizeNigerianPhone(input)).toBeNull();
    expect(isValidNigerianPhone(input)).toBe(false);
  });

  test('sanitises only permitted formatting characters', () => {
    expect(sanitizePhone(' 091-5580 (2922) ')).toBe('09155802922');
    expect(sanitizePhone('091ABC2922')).toBe('091ABC2922');
    expect(sanitizePhone('091$2922')).toBe('091$2922');
  });
});
