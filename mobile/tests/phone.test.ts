import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidNigerianPhone, normalizeNigerianPhone, sanitizePhone } from '../src/utils/phone.ts';

test('normalizes supported Nigerian mobile formats', () => {
  const cases: Array<[string, string]> = [
    ['091 5580 2922', '09155802922'],
    ['091-5580-2922', '09155802922'],
    ['+2349155802922', '09155802922'],
    ['2349155802922', '09155802922'],
    ['9155802922', '09155802922'],
    ['08012345678', '08012345678']
  ];

  for (const [input, expected] of cases) {
    assert.equal(normalizeNigerianPhone(input), expected);
    assert.equal(isValidNigerianPhone(input), true);
  }
});

test('rejects invalid or unsupported phone values', () => {
  const invalid = ['+447700900123', '08012ABC678', '0915580292', '091558029221', '0812345678', '', null, undefined];
  for (const input of invalid) {
    assert.equal(normalizeNigerianPhone(input), null);
    assert.equal(isValidNigerianPhone(input), false);
  }
});

test('sanitize only removes permitted formatting', () => {
  assert.equal(sanitizePhone('(091) 5580-2922'), '09155802922');
  assert.equal(sanitizePhone('091ABC2922'), '091ABC2922');
});
