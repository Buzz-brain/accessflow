export type SensitiveField =
  | 'balance'
  | 'accountNumber'
  | 'amount'
  | 'recipient'
  | 'narration'
  | 'transactionDetails'
  | 'financial';

export const PRIVACY_MESSAGES: Record<SensitiveField, string> = {
  balance: 'Your account balance is hidden.',
  accountNumber: 'Your account number is protected.',
  amount: 'Transaction amount hidden for privacy.',
  recipient: 'Recipient details hidden for privacy.',
  narration: 'Description hidden for privacy.',
  transactionDetails: 'Transaction details are hidden for privacy.',
  financial: 'Sensitive information hidden.'
};

export function privacySafeValue(
  value: string,
  field: SensitiveField,
  privacyProtected: boolean,
  revealed = false
): string {
  if (!privacyProtected || revealed) return value;
  return PRIVACY_MESSAGES[field];
}

export function maskSensitiveValue(value: string, field: SensitiveField): string {
  if (!value) return value;
  if (field === 'balance' || field === 'amount' || field === 'accountNumber') {
    return value.replace(/[0-9]/g, '•');
  }
  return '••••••';
}

export function privacySafeDisplayValue(
  value: string,
  field: SensitiveField,
  privacyProtected: boolean,
  revealed = false
): string {
  if (!privacyProtected || revealed) return value;
  return maskSensitiveValue(value, field);
}

export function privacySafeLabel(
  label: string,
  value: string,
  field: SensitiveField,
  privacyProtected: boolean,
  revealed = false
): string {
  return `${label}: ${privacySafeValue(value, field, privacyProtected, revealed)}`;
}

export function privacySafeSpeech(
  value: string,
  field: SensitiveField,
  privacyProtected: boolean,
  revealed = false
): string {
  return privacySafeValue(value, field, privacyProtected, revealed);
}

export function isSecretInput(secureTextEntry?: boolean, textContentType?: string): boolean {
  return Boolean(secureTextEntry) || textContentType === 'password' || textContentType === 'newPassword' || textContentType === 'oneTimeCode';
}
