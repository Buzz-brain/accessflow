export type GuidanceKind =
  | 'general'
  | 'navigation'
  | 'validation'
  | 'progress'
  | 'financial'
  | 'result'
  | 'sensitive';

export type GuidanceHaptic = 'success' | 'error' | 'warning' | 'selection';

export interface GuidancePolicy {
  voiceGuidanceEnabled: boolean;
  financialAnnouncementsEnabled: boolean;
  privacyMode: boolean;
  voiceSpeed: number;
  screenReaderEnabled: boolean;
  simplifiedNavigation?: boolean;
}

export interface GuidanceRequest {
  message: string;
  kind?: GuidanceKind;
  financial?: boolean;
  sensitive?: boolean;
  privacyFallback?: string;
  privacyOverride?: boolean;
  highPriority?: boolean;
  critical?: boolean;
  force?: boolean;
  key?: string;
  haptic?: GuidanceHaptic;
  forceSpeech?: boolean;
}

export interface GuidanceDecision {
  shouldAnnounce: boolean;
  text: string;
  useScreenReader: boolean;
  useSpeech: boolean;
  rate: number;
  haptic?: GuidanceHaptic;
  dedupeKey: string;
  debounceMs: number;
  critical: boolean;
}

export interface LastAnnouncement {
  key: string;
  at: number;
}

export function resolveVoicePreview({
  voiceGuidanceEnabled,
  screenReaderEnabled
}: {
  voiceGuidanceEnabled: boolean;
  screenReaderEnabled: boolean;
}): { shouldAnnounce: boolean; useScreenReader: boolean; useSpeech: boolean } {
  return {
    shouldAnnounce: voiceGuidanceEnabled,
    useScreenReader: voiceGuidanceEnabled && screenReaderEnabled,
    useSpeech: voiceGuidanceEnabled && !screenReaderEnabled
  };
}

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen'
];

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion'];

const belowThousand = (value: number): string => {
  const parts: string[] = [];
  const hundreds = Math.floor(value / 100);
  if (hundreds > 0) parts.push(`${ONES[hundreds]} hundred`);

  const remainder = value % 100;
  if (remainder < 20) {
    if (remainder > 0 || parts.length === 0) parts.push(ONES[remainder] ?? String(remainder));
    return parts.join(' ');
  }

  const tens = Math.floor(remainder / 10);
  const ones = remainder % 10;
  parts.push(ones === 0 ? TENS[tens] ?? String(remainder) : `${TENS[tens]} ${ONES[ones]}`);
  return parts.join(' ');
};

export function numberToWords(value: number): string {
  if (!Number.isFinite(value) || value < 0) return String(value);
  const rounded = Math.floor(value);
  if (rounded === 0) return 'zero';

  const groups: number[] = [];
  let remaining = rounded;
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const parts: string[] = [];
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group = groups[index];
    if (!group) continue;
    const scale = SCALES[index] ?? '';
    parts.push(scale ? `${belowThousand(group)} ${scale}` : belowThousand(group));
  }
  return parts.join(' ');
}

export function formatKoboForSpeech(kobo: number, currency = 'NGN'): string {
  if (!Number.isFinite(kobo) || kobo < 0) return 'an invalid amount';
  if (currency !== 'NGN') return `${new Intl.NumberFormat('en-NG').format(kobo / 100)} ${currency}`;

  const naira = Math.floor(kobo / 100);
  const remainder = kobo % 100;
  const parts: string[] = [];
  if (naira > 0) parts.push(`${numberToWords(naira)} naira`);
  if (remainder > 0) parts.push(`${numberToWords(remainder)} kobo`);
  return parts.length > 0 ? parts.join(' and ') : 'zero naira';
}

export function formatAccountNumberForSpeech(accountNumber: string): string {
  return accountNumber.replace(/\D/g, '').split('').join(' ');
}

export function buildScreenGuidance(title: string, purpose: string, primaryAction?: string, simplified = false): string {
  if (simplified) return `${title}.${primaryAction ? ` ${primaryAction}.` : ''}`;
  return `${title}. ${purpose}${primaryAction ? ` Primary action: ${primaryAction}.` : ''}`;
}

export function resolveGuidance(
  request: GuidanceRequest,
  policy: GuidancePolicy,
  last: LastAnnouncement | null,
  now: number
): GuidanceDecision {
  const message = request.message.trim();
  const financial = request.financial || request.kind === 'financial';
  const sensitive = request.sensitive || request.kind === 'sensitive' || (financial && policy.privacyMode);
  const hiddenForPrivacy = sensitive && policy.privacyMode && !request.privacyOverride;
  const text = hiddenForPrivacy ? request.privacyFallback ?? 'Sensitive information hidden.' : message;
  const dedupeKey = request.key || message;
  const debounceMs = request.highPriority ? 0 : request.kind === 'navigation' ? 900 : 1200;
  const blocked =
    !message ||
    Boolean(last && last.key === dedupeKey && now - last.at < debounceMs && !request.force);
  const voiceAllowed =
    (request.forceSpeech || policy.voiceGuidanceEnabled) && (!financial || policy.financialAnnouncementsEnabled);
  const useScreenReader = !blocked && voiceAllowed && policy.screenReaderEnabled && !request.forceSpeech;
  const useSpeech = !blocked && voiceAllowed && (request.forceSpeech || !policy.screenReaderEnabled);
  const haptic = blocked ? undefined : request.haptic;

  return {
    shouldAnnounce: !blocked && (useScreenReader || useSpeech || Boolean(haptic)),
    text,
    useScreenReader,
    useSpeech,
    rate: Math.max(0.5, Math.min(2, Number.isFinite(policy.voiceSpeed) ? policy.voiceSpeed : 1)),
    haptic,
    dedupeKey,
    debounceMs,
    critical: Boolean(request.critical)
  };
}

export interface TransferReadbackInput {
  recipientName: string;
  recipientAccountNumber: string;
  recipientBankName?: string;
  amountKobo: number;
  feeKobo?: number;
  totalDebitKobo?: number;
  narration?: string;
  reference?: string;
  currency?: string;
  privacyProtected: boolean;
  revealed: boolean;
}

export interface TransferReadbackMessages {
  recipient: string;
  accountNumber: string;
  amount: string;
  narration: string;
}

const DEFAULT_READBACK_MESSAGES: TransferReadbackMessages = {
  recipient: 'Recipient details hidden for privacy.',
  accountNumber: 'Your account number is protected.',
  amount: 'Transaction amount hidden for privacy.',
  narration: 'Description hidden for privacy.'
};

export function buildTransferReadback(
  input: TransferReadbackInput,
  messages: TransferReadbackMessages = DEFAULT_READBACK_MESSAGES
): string {
  const hidden = input.privacyProtected && !input.revealed;
  const currency = input.currency ?? 'NGN';
  const feeKobo = input.feeKobo ?? 0;
  const totalDebitKobo = input.totalDebitKobo ?? input.amountKobo;
  const parts = ['Please review your transfer.'];

  if (hidden) {
    parts.push(messages.recipient);
  } else {
    parts.push(`Recipient: ${input.recipientName}.`);
    if (input.recipientBankName) parts.push(`Bank: ${input.recipientBankName}.`);
    parts.push(`Account number: ${formatAccountNumberForSpeech(input.recipientAccountNumber)}.`);
  }

  parts.push(
    hidden
      ? messages.amount
      : `Amount: ${formatKoboForSpeech(input.amountKobo, currency)}.`
  );

  if (input.narration) {
    parts.push(hidden ? messages.narration : `Narration: ${input.narration}.`);
  }

  if (!hidden) {
    parts.push(`Transfer fee: ${formatKoboForSpeech(feeKobo, currency)}.`);
    parts.push(`Total debit: ${formatKoboForSpeech(totalDebitKobo, currency)}.`);
  }

  if (!hidden && input.reference) parts.push(`Reference: ${input.reference}.`);
  parts.push('Please confirm the transaction or cancel.');
  return parts.join(' ');
}
