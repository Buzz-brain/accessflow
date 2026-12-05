const FORMATTING_CHARACTERS = /[\s\-().]/g;

export const NIGERIAN_MOBILE_PREFIXES = ['70', '71', '80', '81', '90', '91'] as const;

const MOBILE_NUMBER_PATTERN = /^0(?:70|71|80|81|90|91)\d{8}$/;

export function sanitizePhone(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.replace(FORMATTING_CHARACTERS, '').trim();
}

export function normalizeNigerianPhone(input: unknown): string | null {
  const sanitized = sanitizePhone(input);
  if (!sanitized) return null;

  if (!/^\+?\d+$/.test(sanitized)) return null;

  let candidate: string;

  if (sanitized.startsWith('+234')) {
    const national = sanitized.slice(4);
    if (!/^\d{10}$/.test(national)) return null;
    candidate = `0${national}`;
  } else if (sanitized.startsWith('+')) {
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
}

export function isValidNigerianPhone(input: unknown): boolean {
  return normalizeNigerianPhone(input) !== null;
}

export function formatPhoneForDisplay(phoneNumber: string | null | undefined): string {
  const normalized = normalizeNigerianPhone(phoneNumber);
  if (!normalized) return phoneNumber ?? '—';
  return `${normalized.slice(0, 4)} ${normalized.slice(4, 7)} ${normalized.slice(7)}`;
}
