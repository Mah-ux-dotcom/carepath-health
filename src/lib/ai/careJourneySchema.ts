// Strict structured-output contract for the "care-journey-assist" AI
// feature (the Care Journey narrator).
//
// This schema is deliberately used only to decide whether the AI's
// free-text `summary` is trustworthy enough to display — it is NOT the
// source of the completed/current/pending/next-step facts shown in the
// UI. Those are always computed directly from the real CareJourney
// (see careJourneyAssist.ts's deriveJourneyGroundTruth). The AI's
// completedSteps/currentStep/pendingSteps/nextKnownAction fields exist
// only so the orchestration module can cross-check the AI's claims
// against that ground truth and reject the whole response — even a
// well-typed one — the moment it references a step that doesn't exist or
// mislabels a step's real status (e.g. calling a pending step complete).

import type { CareIntentConfidence } from './careIntentSchema';

const CONFIDENCE_VALUES: readonly CareIntentConfidence[] = ['high', 'medium', 'low'];

const MAX_SUMMARY_LENGTH = 500;
const MAX_STEP_ID_LENGTH = 80;
const MAX_STEP_ARRAY_LENGTH = 20;

// Defense in depth only — React already escapes every string we render.
const EXECUTABLE_CONTENT_PATTERN = /<\s*script|javascript:|on\w+\s*=|<\s*[a-z][^>]*>/i;

function isSafeString(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length <= maxLength && !EXECUTABLE_CONTENT_PATTERN.test(value);
}

function isSafeStepIdArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= MAX_STEP_ARRAY_LENGTH && value.every((v) => isSafeString(v, MAX_STEP_ID_LENGTH));
}

/** Shape exactly as the model was asked for it. Every step id here is
 * still just the model's claim — never trusted as fact until
 * careJourneyAssist.ts cross-checks it against the real journey. */
export interface RawCareJourneyResult {
  summary: string;
  completedSteps: string[];
  currentStep: string | null;
  pendingSteps: string[];
  nextKnownAction: string | null;
  clarificationNeeded: boolean;
  confidence: CareIntentConfidence;
}

/**
 * Strict shape/type validation. Returns null for anything malformed.
 * Unknown/extra keys (e.g. a model-invented `appointmentDate`,
 * `referralId`, `medicalOutcome`) are never read at all.
 */
export function parseRawCareJourneyResult(value: unknown): RawCareJourneyResult | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;

  if (!isSafeString(obj.summary, MAX_SUMMARY_LENGTH)) return null;
  if (!isSafeStepIdArray(obj.completedSteps)) return null;
  if (obj.currentStep !== null && !isSafeString(obj.currentStep, MAX_STEP_ID_LENGTH)) return null;
  if (!isSafeStepIdArray(obj.pendingSteps)) return null;
  if (obj.nextKnownAction !== null && !isSafeString(obj.nextKnownAction, MAX_STEP_ID_LENGTH)) return null;
  if (typeof obj.clarificationNeeded !== 'boolean') return null;
  if (typeof obj.confidence !== 'string' || !CONFIDENCE_VALUES.includes(obj.confidence as CareIntentConfidence)) return null;

  return {
    summary: obj.summary,
    completedSteps: obj.completedSteps as string[],
    currentStep: obj.currentStep as string | null,
    pendingSteps: obj.pendingSteps as string[],
    nextKnownAction: obj.nextKnownAction as string | null,
    clarificationNeeded: obj.clarificationNeeded,
    confidence: obj.confidence as CareIntentConfidence,
  };
}

/**
 * Cross-checks the AI's claims against the real journey's step ids and
 * their REAL statuses. Returns false if the AI referenced a step that
 * doesn't exist, or claimed a status that contradicts reality (e.g. a
 * pending step reported as completed) — in either case the caller must
 * discard the AI's summary entirely, never render it as trustworthy.
 */
export function verifyCareJourneyClaims(
  raw: RawCareJourneyResult,
  stepStatusById: ReadonlyMap<string, 'done' | 'current' | 'upcoming'>,
): boolean {
  const referenced = [...raw.completedSteps, ...raw.pendingSteps, raw.currentStep, raw.nextKnownAction].filter(
    (id): id is string => id !== null,
  );
  if (!referenced.every((id) => stepStatusById.has(id))) return false;

  if (!raw.completedSteps.every((id) => stepStatusById.get(id) === 'done')) return false;
  if (raw.currentStep !== null && stepStatusById.get(raw.currentStep) !== 'current') return false;
  if (!raw.pendingSteps.every((id) => stepStatusById.get(id) === 'upcoming')) return false;
  if (raw.nextKnownAction !== null && stepStatusById.get(raw.nextKnownAction) !== 'upcoming') return false;

  return true;
}

export function parseCareJourneyResult(value: unknown): RawCareJourneyResult | null {
  return parseRawCareJourneyResult(value);
}
