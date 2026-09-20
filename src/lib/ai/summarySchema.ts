// Strict structured-output contract for the "summary-assist" AI feature.
//
// The model is instructed (see the Edge Function's system prompt) to return
// exactly this shape. We never trust that instruction was followed —
// parsePatientSummaryResult re-validates every field before anything is
// rendered as trusted content. A response that fails validation is treated
// exactly like a missing/unavailable AI response (deterministic fallback),
// never rendered as-is.

export interface PatientSummaryResult {
  summary: string;
  relevantHistory: string[];
  medications: string[];
  allergies: string[];
  recentVisits: string[];
  activeReferrals: string[];
  itemsToVerify: string[];
  limitations: string[];
}

const REQUIRED_ARRAY_FIELDS = [
  'relevantHistory',
  'medications',
  'allergies',
  'recentVisits',
  'activeReferrals',
  'itemsToVerify',
  'limitations',
] as const;

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

/**
 * Validates an unknown value (typically a parsed JSON response from the AI
 * backend) against the PatientSummaryResult shape. Returns null — never a
 * partially-trusted object — if anything doesn't match, so callers have a
 * single unambiguous "not safe to render as AI output" signal.
 */
export function parsePatientSummaryResult(value: unknown): PatientSummaryResult | null {
  if (!value || typeof value !== 'object') return null;
  const obj = value as Record<string, unknown>;

  if (typeof obj.summary !== 'string' || obj.summary.trim().length === 0) return null;

  for (const field of REQUIRED_ARRAY_FIELDS) {
    if (!isStringArray(obj[field])) return null;
  }

  return {
    summary: obj.summary,
    relevantHistory: obj.relevantHistory as string[],
    medications: obj.medications as string[],
    allergies: obj.allergies as string[],
    recentVisits: obj.recentVisits as string[],
    activeReferrals: obj.activeReferrals as string[],
    itemsToVerify: obj.itemsToVerify as string[],
    limitations: obj.limitations as string[],
  };
}
