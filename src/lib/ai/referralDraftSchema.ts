// Strict structured-output contract for the "referral-draft-assist" AI
// feature (the provider-side Referral Drafting Assistant).
//
// Same two-stage discipline as careIntentSchema.ts:
//  1. parseRawReferralDraftResult — shape/type validation only. Rejects
//     anything malformed.
//  2. normalizeReferralDraftResult — canonicalizes `requestedService`
//     against the app's real service vocabulary, reusing
//     careIntentSchema.ts's canonicalizeServiceCategory rather than a
//     second synonym table.
//
// `destinationFacilityId` is deliberately NOT verified here — verifying it
// exists and actually offers the requested service requires the current
// live facilities/services state, which this module doesn't have. That
// verification happens in referralDraftAssist.ts (see verifyDestination),
// against real, current AppState data — never trusted from this parse step.

import type { ServiceCategory } from '@/types';
import { canonicalizeServiceCategory } from './careIntentSchema';
import type { CareIntentConfidence, CareIntentUrgency } from './careIntentSchema';

const URGENCY_VALUES: readonly CareIntentUrgency[] = ['routine', 'soon', 'urgent', 'emergency', 'unknown'];
const CONFIDENCE_VALUES: readonly CareIntentConfidence[] = ['high', 'medium', 'low'];

const MAX_SHORT_STRING = 200;
const MAX_LONG_STRING = 400;
const MAX_SUPPORTING_CONTEXT_ITEMS = 6;

// Defense in depth only — React already escapes every string we render.
const EXECUTABLE_CONTENT_PATTERN = /<\s*script|javascript:|on\w+\s*=|<\s*[a-z][^>]*>/i;

function isSafeString(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength && !EXECUTABLE_CONTENT_PATTERN.test(value);
}

/** Shape exactly as the model was asked for it. `requestedService` and
 * `destinationFacilityId` are still the model's own strings — neither has
 * been checked against real canonical data yet. */
export interface RawReferralDraftResult {
  reason: string;
  requestedService: string | null;
  destinationFacilityId: string | null;
  urgency: CareIntentUrgency;
  supportingContext: string[];
  clarificationNeeded: boolean;
  clarificationQuestion: string | null;
  confidence: CareIntentConfidence;
}

/**
 * Strict shape/type validation. Returns null for anything malformed.
 * Unknown/extra keys (e.g. a model-invented `facilityName`,
 * `destinationFacilityName`, `route`, `availability`) are never read —
 * this function only ever extracts the fields listed below.
 */
export function parseRawReferralDraftResult(value: unknown): RawReferralDraftResult | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;

  if (!isSafeString(obj.reason, MAX_LONG_STRING)) return null;

  if (obj.requestedService !== null && !isSafeString(obj.requestedService, 60)) return null;

  if (obj.destinationFacilityId !== null && !isSafeString(obj.destinationFacilityId, MAX_SHORT_STRING)) return null;

  if (typeof obj.urgency !== 'string' || !URGENCY_VALUES.includes(obj.urgency as CareIntentUrgency)) return null;

  if (!Array.isArray(obj.supportingContext) || obj.supportingContext.length > MAX_SUPPORTING_CONTEXT_ITEMS) return null;
  if (!obj.supportingContext.every((s) => isSafeString(s, MAX_LONG_STRING))) return null;

  if (typeof obj.clarificationNeeded !== 'boolean') return null;

  if (obj.clarificationQuestion !== null && !isSafeString(obj.clarificationQuestion, MAX_LONG_STRING)) return null;

  if (typeof obj.confidence !== 'string' || !CONFIDENCE_VALUES.includes(obj.confidence as CareIntentConfidence)) return null;

  return {
    reason: obj.reason,
    requestedService: obj.requestedService as string | null,
    destinationFacilityId: obj.destinationFacilityId as string | null,
    urgency: obj.urgency as CareIntentUrgency,
    supportingContext: obj.supportingContext as string[],
    clarificationNeeded: obj.clarificationNeeded,
    clarificationQuestion: obj.clarificationQuestion as string | null,
    confidence: obj.confidence as CareIntentConfidence,
  };
}

/** Final, normalized shape. `requestedService` is guaranteed to be a real
 * ServiceCategory or null. `destinationFacilityId` is still just the
 * model's SUGGESTION at this point — orchestration independently verifies
 * it against live facility/service data before it can influence anything. */
export interface ReferralDraftResult {
  reason: string;
  requestedService: ServiceCategory | null;
  unresolvedService: string | null;
  suggestedDestinationFacilityId: string | null;
  urgency: CareIntentUrgency;
  supportingContext: string[];
  clarificationNeeded: boolean;
  clarificationQuestion: string | null;
  confidence: CareIntentConfidence;
}

export function normalizeReferralDraftResult(raw: RawReferralDraftResult): ReferralDraftResult {
  const requestedService = raw.requestedService ? canonicalizeServiceCategory(raw.requestedService) : null;
  const unresolvedService = raw.requestedService && !requestedService ? raw.requestedService : null;

  return {
    reason: raw.reason,
    requestedService,
    unresolvedService,
    suggestedDestinationFacilityId: raw.destinationFacilityId,
    urgency: raw.urgency,
    supportingContext: raw.supportingContext,
    clarificationNeeded: raw.clarificationNeeded,
    clarificationQuestion: raw.clarificationQuestion,
    confidence: raw.confidence,
  };
}

/** Convenience: strict parse + normalize in one call. Returns null only
 * when the shape itself is untrustworthy. */
export function parseReferralDraftResult(value: unknown): ReferralDraftResult | null {
  const raw = parseRawReferralDraftResult(value);
  if (!raw) return null;
  return normalizeReferralDraftResult(raw);
}
