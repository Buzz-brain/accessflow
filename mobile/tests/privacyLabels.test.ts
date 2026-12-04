import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PRIVACY_MESSAGES,
  maskSensitiveValue,
  privacySafeDisplayValue,
  privacySafeLabel,
  privacySafeValue,
  isSecretInput
} from '../src/services/privacy/privacyLabels.ts';

test('privacySafeValue masks protected values', () => {
  assert.equal(privacySafeValue('₦25,000', 'balance', true), PRIVACY_MESSAGES.balance);
  assert.equal(privacySafeValue('Ada Okafor', 'recipient', true), PRIVACY_MESSAGES.recipient);
  assert.equal(privacySafeValue('Rent', 'narration', true), PRIVACY_MESSAGES.narration);
});

test('privacySafeValue leaves values visible when unprotected or revealed', () => {
  assert.equal(privacySafeValue('₦25,000', 'balance', false), '₦25,000');
  assert.equal(privacySafeValue('₦25,000', 'balance', true, true), '₦25,000');
});

test('privacySafeLabel combines labels with safe values', () => {
  assert.equal(
    privacySafeLabel('Available balance', '₦25,000', 'balance', true),
    `Available balance: ${PRIVACY_MESSAGES.balance}`
  );
  assert.equal(
    privacySafeLabel('Account number', '0123456789', 'accountNumber', true, true),
    'Account number: 0123456789'
  );
});

test('maskSensitiveValue preserves number shape for balances and account numbers', () => {
  assert.equal(maskSensitiveValue('₦25,000', 'balance'), '₦••,•••');
  assert.equal(maskSensitiveValue('0123 456 7890', 'accountNumber'), '•••• ••• ••••');
  assert.equal(maskSensitiveValue('Rent', 'narration'), '••••••');
});

test('privacySafeDisplayValue shows masked placeholders only while hidden', () => {
  assert.equal(privacySafeDisplayValue('₦25,000', 'balance', true), '₦••,•••');
  assert.equal(privacySafeDisplayValue('₦25,000', 'balance', true, true), '₦25,000');
  assert.equal(privacySafeDisplayValue('₦25,000', 'balance', false), '₦25,000');
});

test('secret inputs are detected from secure flags and text content types', () => {
  assert.equal(isSecretInput(true), true);
  assert.equal(isSecretInput(false, 'password'), true);
  assert.equal(isSecretInput(false, 'newPassword'), true);
  assert.equal(isSecretInput(false, 'oneTimeCode'), true);
  assert.equal(isSecretInput(false, 'email'), false);
});
