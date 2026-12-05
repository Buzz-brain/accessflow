export type UserRole = 'user' | 'admin';

export interface SafeUser {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  username: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface Account {
  id: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
  accountType: 'savings' | 'current';
  currency: string;
  balance: number;
  balanceKobo: number;
}

export interface BalanceSummary {
  accountNumber: string;
  accountName: string;
  bankName: string;
  currency: string;
  balance: number;
  balanceKobo: number;
}

export interface RecipientLookup {
  accountNumber: string;
  recipientName: string;
  bankName: string;
}

export type TransactionType = 'transfer' | 'deposit' | 'withdrawal';
export type TransactionStatus =
  | 'initiated'
  | 'pending_confirmation'
  | 'confirmed'
  | 'processing'
  | 'successful'
  | 'failed'
  | 'cancelled';
export type ConfirmationStatus = 'not_required' | 'pending' | 'confirmed' | 'rejected';
export type TransactionDirection = 'debit' | 'credit';

export interface Transaction {
  id: string;
  reference: string;
  transactionType: TransactionType;
  amount: number;
  amountKobo: number;
  narration: string;
  status: TransactionStatus;
  confirmationStatus: ConfirmationStatus;
  previousBalance: number | null;
  previousBalanceKobo: number | null;
  newBalance: number | null;
  newBalanceKobo: number | null;
  failureReason: string | null;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
  direction?: TransactionDirection;
  counterpartyName?: string | null;
  counterpartyBankName?: string | null;
  counterpartyAccountNumber?: string | null;
  counterpartyAccountLast4?: string | null;
}

export type GestureSensitivity = 'low' | 'medium' | 'high';
export type AccessibilityMode =
  | 'balanced'
  | 'voice_first'
  | 'vibration_first'
  | 'high_contrast'
  | 'simplified'
  | 'custom';

export interface AccessibilityPreferences {
  voiceGuidanceEnabled: boolean;
  financialAnnouncementsEnabled: boolean;
  voiceSpeed: number;
  vibrationEnabled: boolean;
  vibrationIntensity: number;
  gestureSensitivity: GestureSensitivity;
  privacyMode: boolean;
  highContrastEnabled: boolean;
  textScale: number;
  simplifiedNavigation: boolean;
  preferredAccessibilityMode: AccessibilityMode;
  updatedAt: string;
}

export type PreferenceUpdate = Partial<Omit<AccessibilityPreferences, 'updatedAt'>>;

export interface TransferReview {
  recipientName: string;
  recipientAccountNumber: string;
  recipientBankName?: string;
  senderName: string;
  senderAccountNumber: string;
  amount: number;
  amountKobo: number;
  feeKobo?: number;
  totalDebitKobo?: number;
  narration: string;
  reference: string;
  status: TransactionStatus;
  confirmationInstructions: string;
}

export interface TransferReviewData {
  transaction: Transaction;
  review: TransferReview;
}

export interface Criterion {
  id: string;
  name: string;
  code: string;
  dimensionCode: DimensionCode;
  description: string;
  assessmentInstructions: string;
  assessmentMethod: string;
  maximumScore: number;
  isActive: boolean;
}

export type DimensionCode = 'P' | 'O' | 'C' | 'S' | 'A';

export interface Dimension {
  id: string;
  name: string;
  code: DimensionCode;
  description: string;
  weight: number;
  isActive: boolean;
  criteriaCount: number;
  criteria?: Criterion[];
}

export interface EvaluationTask {
  id: string;
  taskName: string;
  description: string;
  taskCode: string;
  isActive: boolean;
}

export interface ResearchParticipant {
  id: string;
  participantCode: string;
  hasAssignedCode: boolean;
  isActive: boolean;
}

export type EvaluationSessionStatus = 'in_progress' | 'completed';

export interface EvaluationSessionRecord {
  id: string;
  participantCode: string;
  participantUserId: string;
  researcherUserId: string;
  startedAt: string;
  completedAt: string | null;
  status: EvaluationSessionStatus;
  notes: string;
  masAssessmentId: string | null;
  susSubmissionId: string | null;
  taskAttemptIds: string[];
}

export type TaskAttemptOutcome = 'success' | 'failure' | 'abandoned';

export interface TaskAttemptRecord {
  id: string;
  participantCode: string;
  researcherUserId: string | null;
  evaluationSessionId: string | null;
  taskId: string;
  startedAt: string;
  completedAt: string | null;
  completionTimeSeconds: number | null;
  isSuccessful: boolean | null;
  outcome: TaskAttemptOutcome | null;
  errorCount: number;
  assistanceRequired: boolean;
  notes: string;
  status: 'in_progress' | 'completed' | 'abandoned';
}

export interface SusQuestion {
  order: number;
  text: string;
}

export interface SusSubmission {
  id: string;
  participantCode: string;
  researcherUserId: string | null;
  evaluationSessionId: string | null;
  responses: number[];
  questionScores: number[];
  totalSusScore: number;
  submittedAt: string;
}

export interface CriterionScore {
  criterionId: string;
  criterionCode: string;
  dimensionCode: DimensionCode;
  criterionName: string;
  score: number;
  evidence: string;
  assessedAt: string;
  assessedBy: string | null;
}

export interface DimensionScore {
  code: DimensionCode;
  name: string;
  score: number | null;
  weight: number;
  weightedContribution: number | null;
  assessedCount: number;
  criteriaCount: number;
}

export interface MasAssessment {
  id: string;
  assessmentName: string;
  assessedVersion: string;
  evaluationSessionId: string | null;
  participantCode: string;
  criteriaSnapshot: Criterion[];
  dimensionsSnapshot: {
    code: DimensionCode;
    name: string;
    description: string;
    weight: number;
    isActive: boolean;
    order: number;
  }[];
  criterionScores: CriterionScore[];
  dimensionScores: DimensionScore[];
  weightsUsed: Record<DimensionCode, number>;
  overallMAS: number | null;
  assessmentStatus: 'draft' | 'completed';
  assessorId: string | null;
  assessmentNotes: string;
  highestDimension: { code: DimensionCode; name: string; score: number } | null;
  lowestDimension: { code: DimensionCode; name: string; score: number } | null;
  lowScoringCriteria: { code: string; name: string; dimensionCode: DimensionCode; score: number }[];
  missingCriteria: string[];
  scoredCriteriaCount: number;
  requiredCriteriaCount: number;
  isComplete: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface TaskMetrics {
  totalAttempts: number;
  successfulAttempts: number;
  unsuccessfulAttempts: number;
  taskSuccessRate: number | null;
  averageCompletionTimeSeconds: number | null;
  timedAttemptsIncluded: number;
}

export interface EvaluationReport {
  evaluationPeriod: { from: string | null; to: string | null; participantCode: string | null };
  mas: {
    overallMAS: number | null;
    dimensionScores: DimensionScore[];
    assessedVersion: string | null;
    completedAt: string | null;
    assessmentId: string | null;
  };
  taskMetrics: TaskMetrics;
  taskBreakdown: { taskId: string; taskName: string; metrics: TaskMetrics }[];
  sessions: { count: number };
  sus: { submissionCount: number; averageScore: number | null; scores: number[] };
  participants: { count: number };
}

export interface ResearchExport {
  generatedAt: string;
  filters: { from: string | null; to: string | null; participantCode: string | null };
  masAssessments: unknown[];
  sessions: unknown[];
  taskAttempts: unknown[];
  susSubmissions: unknown[];
}
