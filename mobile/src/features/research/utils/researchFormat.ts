export const MAS_SCORE_ANCHORS = [
  { minimum: 0, label: '0 — No evidence or does not meet the criterion' },
  { minimum: 25, label: '25 — Severe gaps; substantial support required' },
  { minimum: 50, label: '50 — Partial implementation; some gaps remain' },
  { minimum: 75, label: '75 — Mostly implemented; minor gaps remain' },
  { minimum: 100, label: '100 — Fully implemented with clear evidence' }
] as const;

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Not available';
  return `${Math.round(value)}%`;
}

export function formatScore(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Not available';
  return value.toFixed(2);
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return 'Not available';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.round(seconds % 60);
  return remainder === 0 ? `${minutes} minutes` : `${minutes} minutes ${remainder} seconds`;
}

export function getScoreAnchor(score: number): string {
  const anchor = [...MAS_SCORE_ANCHORS].reverse().find((item) => score >= item.minimum);
  return anchor ? anchor.label : MAS_SCORE_ANCHORS[0].label;
}

export function parseScoreInput(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return null;
  return Math.round(parsed * 100) / 100;
}
