import type { AccessibilityMode, AccessibilityPreferences, DimensionCode, PreferenceUpdate } from '../../../types/models';

export interface MamDimensionMapping {
  code: DimensionCode;
  name: string;
  runtimeFocus: string;
  services: string[];
  userExperience: string;
}

export interface MamCriterionMapping {
  code: string;
  dimensionCode: DimensionCode;
  name: string;
  runtimeRequirement: string;
  screens: string[];
  components: string[];
  services: string[];
  preferenceKeys: (keyof AccessibilityPreferences)[];
}

export const MAM_DIMENSIONS: MamDimensionMapping[] = [
  {
    code: 'P',
    name: 'Perceptual',
    runtimeFocus: 'Make banking information perceivable through speech, readable text, contrast and safe visual masking.',
    services: ['FeedbackProvider', 'spokenGuidance', 'createTheme', 'privacyLabels'],
    userExperience: 'Balances, amounts, account details and status changes can be received without relying on sight.'
  },
  {
    code: 'O',
    name: 'Operational',
    runtimeFocus: 'Provide predictable, reachable and forgiving interactions across banking tasks.',
    services: ['useAccessibilityLayer', 'Button', 'IconButton', 'Input', 'AppModal'],
    userExperience: 'Controls have consistent roles, useful hints, adequate touch tolerance and recoverable error paths.'
  },
  {
    code: 'C',
    name: 'Cognitive',
    runtimeFocus: 'Reduce ambiguity with step guidance, plain-language prompts, review and explicit confirmation.',
    services: ['useScreenGuidance', 'FeedbackProvider', 'transferReadback', 'TransactionRow'],
    userExperience: 'Users understand where they are, what happens next and that no money moves before confirmation.'
  },
  {
    code: 'S',
    name: 'Security',
    runtimeFocus: 'Keep authentication and financial actions understandable without exposing secrets or private values.',
    services: ['privacyLabels', 'useSensitiveReveal', 'FeedbackProvider', 'transaction.service'],
    userExperience: 'Secrets are never spoken, sensitive values stay hidden by default and transfers require deliberate confirmation.'
  },
  {
    code: 'A',
    name: 'Assistive Technology Integration',
    runtimeFocus: 'Expose correct native semantics and dynamic announcements for TalkBack and VoiceOver.',
    services: ['AccessibilityInfo', 'FeedbackProvider', 'useScreenGuidance', 'AppModal'],
    userExperience: 'Native screen readers receive labels, roles, states, hints and announcements across the app.'
  }
];

export const MAM_CRITERIA: MamCriterionMapping[] = [
  {
    code: 'P01',
    dimensionCode: 'P',
    name: 'Meaningful accessible labels on interactive controls',
    runtimeRequirement: 'Every interactive banking control exposes a purpose-revealing accessibilityLabel and hint.',
    screens: ['login', 'register', 'home', 'account', 'transfer', 'transactions', 'transaction-detail', 'accessibility'],
    components: ['Button', 'IconButton', 'Input', 'PressableRow', 'SwitchRow', 'SegmentedControl', 'Stepper'],
    services: ['useAccessibilityLayer'],
    preferenceKeys: ['textScale', 'highContrastEnabled', 'simplifiedNavigation']
  },
  {
    code: 'P02',
    dimensionCode: 'P',
    name: 'Account balances communicated through accessible output',
    runtimeRequirement: 'Balances are formatted for speech and hidden unless privacy rules allow them.',
    screens: ['login', 'register', 'home', 'account', 'transfer'],
    components: ['BalanceCard', 'ReviewDetailsCard'],
    services: ['spokenGuidance', 'FeedbackProvider', 'privacyLabels'],
    preferenceKeys: ['financialAnnouncementsEnabled', 'privacyMode', 'voiceSpeed']
  },
  {
    code: 'P03',
    dimensionCode: 'P',
    name: 'Text resizing works correctly',
    runtimeRequirement: 'textScale changes typography tokens and all shared text components honour them.',
    screens: ['all'],
    components: ['AppText', 'Screen', 'Input', 'Button'],
    services: ['createTheme', 'AppThemeProvider'],
    preferenceKeys: ['textScale']
  },
  {
    code: 'P04',
    dimensionCode: 'P',
    name: 'Sufficient contrast for important information',
    runtimeRequirement: 'highContrastEnabled selects high-contrast colour tokens for balances, labels and statuses.',
    screens: ['all'],
    components: ['Card', 'BalanceCard', 'TransactionRow', 'StatusBadge'],
    services: ['createTheme', 'AppThemeProvider'],
    preferenceKeys: ['highContrastEnabled']
  },
  {
    code: 'P05',
    dimensionCode: 'P',
    name: 'Dynamic transaction updates are announced',
    runtimeRequirement: 'Review, processing, success, failure and cancellation produce structured feedback.',
    screens: ['transfer', 'transactions', 'transaction-detail'],
    components: ['ProcessingOverlay', 'StatusBadge', 'ErrorState'],
    services: ['FeedbackProvider', 'transaction.service'],
    preferenceKeys: ['voiceGuidanceEnabled', 'financialAnnouncementsEnabled', 'privacyMode']
  },
  {
    code: 'O01',
    dimensionCode: 'O',
    name: 'Screen-reader navigation of controls',
    runtimeRequirement: 'Core banking controls remain reachable and activation feedback is exposed semantically.',
    screens: ['login', 'home', 'transfer', 'transactions', 'transaction-detail'],
    components: ['Button', 'Input', 'TransactionRow', 'ReviewDetailsCard'],
    services: ['useAccessibilityLayer', 'useScreenGuidance'],
    preferenceKeys: ['simplifiedNavigation', 'gestureSensitivity']
  },
  {
    code: 'O02',
    dimensionCode: 'O',
    name: 'Logical focus and reading order',
    runtimeRequirement: 'Screens render task order in DOM/native order: heading, guidance, fields, review, actions.',
    screens: ['transfer', 'account', 'transactions', 'transaction-detail'],
    components: ['Screen', 'AppHeader', 'ReviewDetailsCard', 'TransferStepIndicator'],
    services: ['useScreenGuidance'],
    preferenceKeys: ['simplifiedNavigation']
  },
  {
    code: 'O03',
    dimensionCode: 'O',
    name: 'Forms completable without visual interaction',
    runtimeRequirement: 'Login, registration, search, recipient and amount inputs expose labels, hints and error alerts.',
    screens: ['login', 'register', 'transactions', 'transfer'],
    components: ['Input', 'Button', 'ErrorState'],
    services: ['FeedbackProvider'],
    preferenceKeys: ['voiceGuidanceEnabled', 'simplifiedNavigation']
  },
  {
    code: 'O04',
    dimensionCode: 'O',
    name: 'Clear accessible roles and states',
    runtimeRequirement: 'Buttons, switches, radios, progress indicators and dialogs expose roles and current state.',
    screens: ['all'],
    components: ['Button', 'SwitchRow', 'SegmentedControl', 'AppModal', 'TransferStepIndicator'],
    services: ['useAccessibilityLayer'],
    preferenceKeys: ['highContrastEnabled', 'gestureSensitivity']
  },
  {
    code: 'O05',
    dimensionCode: 'O',
    name: 'Consistent access to important banking functions',
    runtimeRequirement: 'Balance, history, transfer and accessibility functions stay reachable through tabs and dashboard actions.',
    screens: ['home', 'transactions', 'transfer', 'accessibility', 'profile'],
    components: ['QuickActions', 'AppTabLayout', 'PressableRow'],
    services: ['useAccessibilityLayer'],
    preferenceKeys: ['simplifiedNavigation']
  },
  {
    code: 'C01',
    dimensionCode: 'C',
    name: 'Understandable banking instructions',
    runtimeRequirement: 'Guidance uses plain language and explains the next deliberate action.',
    screens: ['login', 'register', 'home', 'account', 'transfer', 'transactions'],
    components: ['ErrorState', 'EmptyState', 'TransferStepIndicator'],
    services: ['buildScreenGuidance', 'FeedbackProvider'],
    preferenceKeys: ['simplifiedNavigation', 'voiceGuidanceEnabled']
  },
  {
    code: 'C02',
    dimensionCode: 'C',
    name: 'Simple and predictable navigation',
    runtimeRequirement: 'Navigation labels and step order remain consistent; simplifiedNavigation shortens guidance.',
    screens: ['all'],
    components: ['AppTabLayout', 'AppHeader', 'TransferStepIndicator'],
    services: ['buildScreenGuidance', 'useAccessibilityLayer'],
    preferenceKeys: ['simplifiedNavigation', 'preferredAccessibilityMode']
  },
  {
    code: 'C03',
    dimensionCode: 'C',
    name: 'Transaction review before execution',
    runtimeRequirement: 'Transfer review presents all fields and moves no money until explicit confirmation.',
    screens: ['transfer'],
    components: ['ReviewDetailsCard', 'TransferStepIndicator'],
    services: ['transaction.service', 'transferReadback', 'FeedbackProvider'],
    preferenceKeys: ['privacyMode', 'financialAnnouncementsEnabled']
  },
  {
    code: 'C04',
    dimensionCode: 'C',
    name: 'Recovery-oriented error messages',
    runtimeRequirement: 'Validation and API errors announce what happened and offer recovery actions.',
    screens: ['login', 'register', 'home', 'account', 'transfer', 'transactions', 'transaction-detail'],
    components: ['ErrorState', 'Input', 'Button'],
    services: ['FeedbackProvider', 'toApiError'],
    preferenceKeys: ['voiceGuidanceEnabled']
  },
  {
    code: 'C05',
    dimensionCode: 'C',
    name: 'Explicit confirmation for irreversible actions',
    runtimeRequirement: 'Review, replay, cancel and confirm remain separate controls; speech completion never confirms.',
    screens: ['transfer'],
    components: ['Button', 'AppModal', 'ReviewDetailsCard'],
    services: ['transaction.service', 'transferReadback', 'FeedbackProvider'],
    preferenceKeys: ['privacyMode', 'vibrationEnabled']
  },
  {
    code: 'S01',
    dimensionCode: 'S',
    name: 'Nonvisual login interaction',
    runtimeRequirement: 'Login screen guidance, labels and errors support complete nonvisual sign-in.',
    screens: ['login'],
    components: ['Input', 'Button', 'SwitchRow'],
    services: ['useScreenGuidance', 'FeedbackProvider'],
    preferenceKeys: ['voiceGuidanceEnabled', 'simplifiedNavigation']
  },
  {
    code: 'S02',
    dimensionCode: 'S',
    name: 'Accessible authentication inputs',
    runtimeRequirement: 'Password and secure fields never expose their entered value through accessibilityValue or speech.',
    screens: ['login', 'register'],
    components: ['Input'],
    services: ['privacyLabels', 'FeedbackProvider'],
    preferenceKeys: ['privacyMode']
  },
  {
    code: 'S03',
    dimensionCode: 'S',
    name: 'Sensitive transaction details verifiable before execution',
    runtimeRequirement: 'Read-back covers recipient, bank, account, amount, narration, fee and total with privacy-safe fallbacks.',
    screens: ['transfer'],
    components: ['ReviewDetailsCard', 'PrivacyRevealButton'],
    services: ['transferReadback', 'privacyLabels', 'useSensitiveReveal'],
    preferenceKeys: ['privacyMode', 'financialAnnouncementsEnabled']
  },
  {
    code: 'S04',
    dimensionCode: 'S',
    name: 'Transaction confirmation required before processing',
    runtimeRequirement: 'Confirmation sends confirmed:true and success is announced only after backend confirmation.',
    screens: ['transfer'],
    components: ['Button', 'ProcessingOverlay'],
    services: ['transaction.service', 'FeedbackProvider'],
    preferenceKeys: ['vibrationEnabled', 'vibrationIntensity']
  },
  {
    code: 'S05',
    dimensionCode: 'S',
    name: 'Privacy mode protects spoken information',
    runtimeRequirement: 'Privacy mode masks speech, screen-reader labels and visible sensitive values until intentional reveal.',
    screens: ['home', 'account', 'transfer', 'transactions', 'transaction-detail', 'profile', 'accessibility'],
    components: ['BalanceCard', 'TransactionRow', 'ReviewDetailsCard', 'PrivacyRevealButton'],
    services: ['privacyLabels', 'useSensitiveReveal', 'resolveGuidance'],
    preferenceKeys: ['privacyMode', 'financialAnnouncementsEnabled']
  },
  {
    code: 'A01',
    dimensionCode: 'A',
    name: 'Compatibility with Android TalkBack',
    runtimeRequirement: 'Native accessibility labels, roles and announcements remain active and are not replaced by Expo Speech.',
    screens: ['all'],
    components: ['Button', 'Input', 'TransactionRow', 'AppModal'],
    services: ['AccessibilityInfo', 'FeedbackProvider'],
    preferenceKeys: ['voiceGuidanceEnabled', 'preferredAccessibilityMode']
  },
  {
    code: 'A02',
    dimensionCode: 'A',
    name: 'Compatibility with iOS VoiceOver',
    runtimeRequirement: 'Native accessibility labels, roles and announcements remain active and are not replaced by Expo Speech.',
    screens: ['all'],
    components: ['Button', 'Input', 'TransactionRow', 'AppModal'],
    services: ['AccessibilityInfo', 'FeedbackProvider'],
    preferenceKeys: ['voiceGuidanceEnabled', 'preferredAccessibilityMode']
  },
  {
    code: 'A03',
    dimensionCode: 'A',
    name: 'Dynamic content announcements',
    runtimeRequirement: 'Important state changes use accessibilityFeedback and a sequential speech queue.',
    screens: ['login', 'register', 'home', 'transfer', 'transactions', 'profile'],
    components: ['ToastProvider', 'ProcessingOverlay', 'StatusBadge'],
    services: ['FeedbackProvider', 'speechQueue'],
    preferenceKeys: ['voiceGuidanceEnabled', 'voiceSpeed']
  },
  {
    code: 'A04',
    dimensionCode: 'A',
    name: 'Consistent screen-reader navigation across screens',
    runtimeRequirement: 'useScreenGuidance and shared components provide the same pattern on every core screen.',
    screens: ['login', 'register', 'home', 'account', 'transfer', 'transactions', 'transaction-detail', 'profile'],
    components: ['Screen', 'AppHeader', 'Button', 'TransactionRow'],
    services: ['useScreenGuidance', 'useAccessibilityLayer'],
    preferenceKeys: ['simplifiedNavigation', 'preferredAccessibilityMode']
  },
  {
    code: 'A05',
    dimensionCode: 'A',
    name: 'Exposed labels, roles and states',
    runtimeRequirement: 'Shared controls expose complete native accessibility metadata across all banking screens.',
    screens: ['all'],
    components: ['Button', 'IconButton', 'Input', 'SwitchRow', 'SegmentedControl', 'Stepper', 'AppModal'],
    services: ['useAccessibilityLayer'],
    preferenceKeys: ['highContrastEnabled', 'textScale', 'gestureSensitivity']
  }
];

export const MAM_CRITERIA_BY_DIMENSION: Record<DimensionCode, MamCriterionMapping[]> = {
  P: MAM_CRITERIA.filter((criterion) => criterion.dimensionCode === 'P'),
  O: MAM_CRITERIA.filter((criterion) => criterion.dimensionCode === 'O'),
  C: MAM_CRITERIA.filter((criterion) => criterion.dimensionCode === 'C'),
  S: MAM_CRITERIA.filter((criterion) => criterion.dimensionCode === 'S'),
  A: MAM_CRITERIA.filter((criterion) => criterion.dimensionCode === 'A')
};

export function getMamDimension(code: DimensionCode): MamDimensionMapping | undefined {
  return MAM_DIMENSIONS.find((dimension) => dimension.code === code);
}

export function getMamCriterion(code: string): MamCriterionMapping | undefined {
  return MAM_CRITERIA.find((criterion) => criterion.code === code.toUpperCase());
}

export function getCriteriaForDimension(code: DimensionCode): MamCriterionMapping[] {
  return MAM_CRITERIA_BY_DIMENSION[code] ?? [];
}

export function getCriteriaForScreen(screen: string): MamCriterionMapping[] {
  return MAM_CRITERIA.filter(
    (criterion) => criterion.screens.includes(screen) || criterion.screens.includes('all')
  );
}

export const ACCESSIBILITY_PROFILES: Record<AccessibilityMode, PreferenceUpdate> = {
  balanced: {
    voiceGuidanceEnabled: true,
    financialAnnouncementsEnabled: true,
    voiceSpeed: 1,
    vibrationEnabled: true,
    vibrationIntensity: 50,
    gestureSensitivity: 'medium',
    privacyMode: false,
    highContrastEnabled: false,
    textScale: 1,
    simplifiedNavigation: false
  },
  voice_first: {
    voiceGuidanceEnabled: true,
    financialAnnouncementsEnabled: true,
    voiceSpeed: 0.9,
    vibrationEnabled: true,
    vibrationIntensity: 35,
    gestureSensitivity: 'medium',
    highContrastEnabled: false,
    textScale: 1.1,
    simplifiedNavigation: false
  },
  vibration_first: {
    voiceGuidanceEnabled: false,
    financialAnnouncementsEnabled: false,
    voiceSpeed: 1,
    vibrationEnabled: true,
    vibrationIntensity: 80,
    gestureSensitivity: 'medium',
    highContrastEnabled: false,
    textScale: 1,
    simplifiedNavigation: false
  },
  high_contrast: {
    voiceGuidanceEnabled: true,
    financialAnnouncementsEnabled: true,
    highContrastEnabled: true,
    textScale: 1.1,
    vibrationEnabled: true,
    vibrationIntensity: 50
  },
  simplified: {
    voiceGuidanceEnabled: true,
    financialAnnouncementsEnabled: true,
    voiceSpeed: 0.9,
    highContrastEnabled: false,
    textScale: 1.1,
    simplifiedNavigation: true,
    vibrationEnabled: true,
    vibrationIntensity: 50
  },
  custom: {
    preferredAccessibilityMode: 'custom'
  }
};

export const ACCESSIBILITY_PROFILE_OPTIONS: { label: string; value: AccessibilityMode }[] = [
  { label: 'Balanced', value: 'balanced' },
  { label: 'Voice', value: 'voice_first' },
  { label: 'Vibration', value: 'vibration_first' },
  { label: 'Contrast', value: 'high_contrast' },
  { label: 'Simple', value: 'simplified' },
  { label: 'Custom', value: 'custom' }
];

export function profilePatchForMode(mode: AccessibilityMode): PreferenceUpdate {
  return { ...ACCESSIBILITY_PROFILES[mode], preferredAccessibilityMode: mode };
}

export function getTouchHitSlop(sensitivity: AccessibilityPreferences['gestureSensitivity']): number {
  if (sensitivity === 'low') return 12;
  if (sensitivity === 'high') return 2;
  return 6;
}

export function isSimplifiedGuidance(preferences: AccessibilityPreferences): boolean {
  return preferences.simplifiedNavigation === true;
}
