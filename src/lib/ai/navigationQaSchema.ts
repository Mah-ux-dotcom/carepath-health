// Strict structured-output contract for the "navigation-qa" AI feature
// (the grounded Hospital Navigation Q&A assistant).
//
// Deliberately narrower than Phase 2/3's schemas in one important way:
// there is NO `routeSteps` (or any route/building/room/distance/travel-time
// field) in what we accept from the model at all. Section 6/14 of this
// phase's brief are explicit that the route itself must be deterministic,
// constructed only from canonical facility data — not just verified after
// the fact, but never even parsed as a candidate value from the AI in the
// first place. The model's only job is to say WHICH canonical destination
// (by type + id) the question is about; src/lib/ai/navigationQaAssist.ts
// is the sole authority on WHERE that destination actually is.

import { canonicalizeServiceCategory } from './careIntentSchema';
import type { CareIntentConfidence } from './careIntentSchema';
import type { ServiceCategory } from '@/types';

export type NavDestinationType = 'department' | 'service' | 'location' | 'room' | 'unknown';
const DESTINATION_TYPE_VALUES: readonly NavDestinationType[] = ['department', 'service', 'location', 'room', 'unknown'];
const CONFIDENCE_VALUES: readonly CareIntentConfidence[] = ['high', 'medium', 'low'];

const MAX_ANSWER_LENGTH = 300;
const MAX_ID_LENGTH = 80;
const MAX_QUESTION_LENGTH = 300;

// Defense in depth only — React already escapes every string we render.
const EXECUTABLE_CONTENT_PATTERN = /<\s*script|javascript:|on\w+\s*=|<\s*[a-z][^>]*>/i;

function isSafeString(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length <= maxLength && !EXECUTABLE_CONTENT_PATTERN.test(value);
}

/** Shape exactly as the model was asked for it. `destinationId` is still
 * just the model's claim at this point — never verified here. */
export interface RawNavigationAnswerResult {
  answer: string;
  destinationType: NavDestinationType;
  destinationId: string | null;
  confidence: CareIntentConfidence;
  clarificationNeeded: boolean;
  clarificationQuestion: string | null;
}

/**
 * Strict shape/type validation. Returns null for anything malformed.
 * Unknown/extra keys — a model-invented `route`, `building`, `floor`,
 * `room`, `distanceKm`, `travelTimeMinutes`, `coordinates`,
 * `accessibility`, `availability` — are never read at all. This function
 * only ever extracts the fields listed below.
 */
export function parseRawNavigationAnswerResult(value: unknown): RawNavigationAnswerResult | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;

  if (!isSafeString(obj.answer, MAX_ANSWER_LENGTH)) return null;

  if (typeof obj.destinationType !== 'string' || !DESTINATION_TYPE_VALUES.includes(obj.destinationType as NavDestinationType)) return null;

  if (obj.destinationId !== null && !isSafeString(obj.destinationId, MAX_ID_LENGTH)) return null;

  if (typeof obj.confidence !== 'string' || !CONFIDENCE_VALUES.includes(obj.confidence as CareIntentConfidence)) return null;

  if (typeof obj.clarificationNeeded !== 'boolean') return null;

  if (obj.clarificationQuestion !== null && !isSafeString(obj.clarificationQuestion, MAX_ANSWER_LENGTH)) return null;

  return {
    answer: obj.answer,
    destinationType: obj.destinationType as NavDestinationType,
    destinationId: obj.destinationId as string | null,
    confidence: obj.confidence as CareIntentConfidence,
    clarificationNeeded: obj.clarificationNeeded,
    clarificationQuestion: obj.clarificationQuestion as string | null,
  };
}

/** For destinationType "service", normalizes destinationId against the
 * app's real canonical service vocabulary (reused from Phase 2 — never a
 * second copy). Returns null if it doesn't map to a real category; the
 * caller (navigationQaAssist.ts) treats that exactly like any other
 * failed resolution — never invented. */
export function canonicalizeNavigationServiceId(raw: string): ServiceCategory | null {
  return canonicalizeServiceCategory(raw);
}

export function isSafeQuestion(value: unknown): value is string {
  return isSafeString(value, MAX_QUESTION_LENGTH);
}

/** Convenience: parse only (there is no separate "normalize" step here —
 * unlike service categories, department/location ids and room numbers
 * have no synonym table; they either match live facility data exactly or
 * they don't, which is verified in the orchestration module). */
export function parseNavigationAnswerResult(value: unknown): RawNavigationAnswerResult | null {
  return parseRawNavigationAnswerResult(value);
}
