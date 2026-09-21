// Care Navigator AI orchestration.
//
// Flow (see the Phase 2 architecture): user's natural-language request ->
// deterministic emergency/urgency scan (careEngine.ts, unmodified, always
// runs first) -> AI/mock structured interpretation attempt -> strict
// validation (careIntentSchema.ts) -> merge, where the deterministic scan
// can only ever be reinforced, never downgraded -> a single outcome object
// the UI renders. Facility matching itself happens in the UI layer using
// matchFacilitiesForServiceCategories (careEngine.ts) — this module never
// touches facility/service data, it only produces the interpreted intent.

import { interpretCareRequest } from '@/lib/careEngine';
import type { CareIntent } from '@/types';
import { callAiAssistant } from './client';
import { parseCareIntentResult, type CareIntentResult, type CareIntentUrgency } from './careIntentSchema';

export type CareNavigatorKind = 'ai' | 'mock' | 'fallback';

export interface CareNavigatorOutcome {
  kind: CareNavigatorKind;
  /** Always the real, unmodified careEngine.ts result for this exact input
   * — the sole source of truth for `isEmergency` and the safety floor. */
  deterministic: CareIntent;
  /** The structured interpretation to render. Its `urgency` has already
   * been merged with the deterministic floor and can never read lower
   * than what careEngine.ts determined. */
  structured: CareIntentResult;
  /** Convenience alias of deterministic.isEmergency — AI can never change
   * this value; it is never read from the AI response. */
  isEmergency: boolean;
  disclaimerOrNotice: string;
}

const URGENCY_RANK: Record<CareIntentUrgency, number> = {
  unknown: 0,
  routine: 1,
  soon: 2,
  urgent: 3,
  emergency: 4,
};

/** Exported so every AI feature that estimates urgency from free text (the
 * Care Navigator here, the Referral Drafting Assistant in Phase 3) shares
 * one implementation of "the deterministic scan is the floor" — never two
 * copies of the same safety-critical rule. */
export function deterministicFloor(det: CareIntent): CareIntentUrgency {
  if (det.isEmergency) return 'emergency';
  if (det.urgency === 'urgent') return 'urgent'; // careEngine's "concerning wording" bump
  return 'routine';
}

/** AI may raise urgency (increase caution). It may never lower it below
 * what the deterministic scan already established — this is the literal
 * enforcement of "deterministic emergency check has final authority." */
export function mergeUrgency(det: CareIntent, aiUrgency: CareIntentUrgency): CareIntentUrgency {
  const floor = deterministicFloor(det);
  return URGENCY_RANK[aiUrgency] > URGENCY_RANK[floor] ? aiUrgency : floor;
}

function syntheticStructuredFromDeterministic(det: CareIntent): CareIntentResult {
  return {
    careIntent: det.intent,
    requestedServices: [det.serviceCategory],
    unresolvedServices: [],
    patientType: null,
    urgency: deterministicFloor(det),
    clarificationNeeded: false,
    clarificationQuestion: null,
    confidence: 'medium',
  };
}

const REQUEST_TIMEOUT_MS = 12000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('AI request timed out.')), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (err) => { clearTimeout(timer); reject(err); },
    );
  });
}

/**
 * Interprets a patient's free-text Care Navigator request.
 *
 * Only `{ request: rawInput }` is ever sent to the AI backend — no Health
 * Passport, no patient ID/name, no facility data. `interpretCareRequest`
 * (careEngine.ts) always runs first, synchronously, regardless of whether
 * the AI call succeeds, times out, or is unavailable — this function can
 * add nuance on top of it, but can never override its emergency/urgency
 * determination downward.
 */
export async function interpretCareRequestWithAi(rawInput: string): Promise<CareNavigatorOutcome> {
  const deterministic = interpretCareRequest(rawInput);

  const runFallback = (): CareNavigatorOutcome => ({
    kind: 'fallback',
    deterministic,
    structured: syntheticStructuredFromDeterministic(deterministic),
    isEmergency: deterministic.isEmergency,
    disclaimerOrNotice: 'Deterministic interpretation — AI unavailable.',
  });

  if (!rawInput.trim()) return runFallback();

  let aiResult;
  try {
    aiResult = await withTimeout(
      callAiAssistant({ feature: 'care-intent-assist', payload: { request: rawInput } }),
      REQUEST_TIMEOUT_MS,
    );
  } catch {
    return runFallback();
  }

  if (aiResult.status === 'unavailable' || aiResult.status === 'error') {
    return runFallback();
  }

  const parsed = parseCareIntentResult(aiResult.data);
  if (!parsed) {
    return runFallback();
  }

  const structured: CareIntentResult = { ...parsed, urgency: mergeUrgency(deterministic, parsed.urgency) };

  if (aiResult.provider === 'mock') {
    return {
      kind: 'mock',
      deterministic,
      structured,
      isEmergency: deterministic.isEmergency,
      disclaimerOrNotice: 'Demo AI mode — no real AI model was called.',
    };
  }

  return {
    kind: 'ai',
    deterministic,
    structured,
    isEmergency: deterministic.isEmergency,
    disclaimerOrNotice: 'AI-assisted interpretation — verify the information below.',
  };
}
