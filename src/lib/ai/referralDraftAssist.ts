// Referral Drafting Assistant orchestration.
//
// Turns a provider's free-text referral reason into a structured DRAFT
// only — it never creates, submits, or otherwise mutates a referral. The
// existing referral state machine (ADD_REFERRAL, dispatched from
// CreateReferralModal only on an explicit "Create Referral" click) is
// completely untouched by this module.
//
// Flow: deterministic emergency/urgency scan (careEngine.ts, always runs
// first) -> AI/mock structured draft attempt, given only the reason text,
// already-authorized patient context, and minimal canonical destination
// metadata -> strict validation -> independent verification of the
// suggested destination against LIVE facility/service data (never trusted
// from the AI response) -> urgency merge (AI can raise, never lower, the
// deterministic floor) -> a single outcome the UI renders.

import { interpretCareRequest } from '@/lib/careEngine';
import type { Facility, ServiceCategory, ServiceItem } from '@/types';
import { callAiAssistant } from './client';
import { deterministicFloor, mergeUrgency } from './careIntentAssist';
import type { CareIntentConfidence, CareIntentUrgency } from './careIntentSchema';
import { parseReferralDraftResult } from './referralDraftSchema';

export type ReferralDraftKind = 'ai' | 'mock' | 'fallback';

/** Minimal, non-PHI facility metadata sent to the AI so it can select a
 * destination among what actually exists — never invents one. */
export interface AvailableDestination {
  facilityId: string;
  name: string;
  services: ServiceCategory[];
}

export interface ReferralDraft {
  reason: string;
  requestedService: ServiceCategory | null;
  unresolvedService: string | null;
  /** Only ever a real, currently-eligible facility id, or null. Never the
   * AI's raw suggestion — see verifyDestination. */
  destinationFacilityId: string | null;
  destinationFacilityName: string | null;
  /** Set when the AI suggested a destination that failed independent
   * verification (didn't exist, or doesn't offer the requested service) —
   * shown to the provider for transparency, never treated as real. */
  rejectedDestinationNote: string | null;
  urgency: CareIntentUrgency;
  supportingContext: string[];
  clarificationNeeded: boolean;
  clarificationQuestion: string | null;
  confidence: CareIntentConfidence;
}

export type ReferralDraftOutcome =
  | { kind: 'ai'; draft: ReferralDraft; disclaimer: string }
  | { kind: 'mock'; draft: ReferralDraft; notice: string }
  | { kind: 'fallback'; draft: ReferralDraft; reason: string };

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
 * The sole authority on whether an AI-suggested destination is real and
 * eligible. Never trusts the AI's facilityId — always re-derives against
 * the live `facilities`/`services` arrays passed in by the caller.
 */
function verifyDestination(
  suggestedFacilityId: string | null,
  requestedService: ServiceCategory | null,
  facilities: Facility[],
  services: ServiceItem[],
): { facilityId: string | null; facilityName: string | null; note: string | null } {
  if (!suggestedFacilityId) return { facilityId: null, facilityName: null, note: null };

  const facility = facilities.find((f) => f.id === suggestedFacilityId);
  if (!facility) {
    return {
      facilityId: null,
      facilityName: null,
      note: 'The suggested destination does not exist in CarePath\'s facility records and was not applied.',
    };
  }

  if (requestedService) {
    const service = services.find((s) => s.category === requestedService);
    const offers = service ? facility.serviceIds.includes(service.id) : false;
    if (!offers) {
      return {
        facilityId: null,
        facilityName: null,
        note: `${facility.name} does not offer the requested service and was not applied as the destination.`,
      };
    }
  }

  return { facilityId: facility.id, facilityName: facility.name, note: null };
}

function syntheticDraftFromDeterministic(reason: string, det: ReturnType<typeof interpretCareRequest>): ReferralDraft {
  return {
    reason,
    requestedService: det.serviceCategory,
    unresolvedService: null,
    destinationFacilityId: null,
    destinationFacilityName: null,
    rejectedDestinationNote: null,
    urgency: deterministicFloor(det),
    supportingContext: [],
    clarificationNeeded: false,
    clarificationQuestion: null,
    confidence: 'medium',
  };
}

/**
 * Requests a structured referral draft.
 *
 * `authorizedPayload` must already be built from
 * buildAuthorizedPassportPayload() (or be `{}` when the provider has no
 * granted permission for this patient) — this function does not itself
 * enforce consent, it only ever forwards what the caller already gated.
 * `facilities`/`services` are used only locally to build the minimal
 * destination list and to verify the AI's suggestion afterward; the AI
 * response is never allowed to bypass this check.
 */
export async function requestReferralDraft(params: {
  reason: string;
  authorizedPayload: Record<string, unknown>;
  facilities: Facility[];
  services: ServiceItem[];
}): Promise<ReferralDraftOutcome> {
  const { reason, authorizedPayload, facilities, services } = params;
  const deterministic = interpretCareRequest(reason);

  const runFallback = (failureReason: string): ReferralDraftOutcome => ({
    kind: 'fallback',
    draft: syntheticDraftFromDeterministic(reason, deterministic),
    reason: failureReason,
  });

  if (!reason.trim()) return runFallback('No referral reason was entered.');

  const availableDestinations: AvailableDestination[] = facilities.map((f) => ({
    facilityId: f.id,
    name: f.name,
    services: Array.from(new Set(services.filter((s) => f.serviceIds.includes(s.id)).map((s) => s.category))),
  }));

  let aiResult;
  try {
    aiResult = await withTimeout(
      callAiAssistant({
        feature: 'referral-draft-assist',
        payload: { reason, authorized: authorizedPayload, availableDestinations },
      }),
      REQUEST_TIMEOUT_MS,
    );
  } catch (err) {
    return runFallback(err instanceof Error ? err.message : 'AI request failed.');
  }

  if (aiResult.status === 'unavailable' || aiResult.status === 'error') {
    return runFallback(aiResult.reason);
  }

  const parsed = parseReferralDraftResult(aiResult.data);
  if (!parsed) {
    return runFallback('AI response did not match the expected structured format.');
  }

  const verified = verifyDestination(parsed.suggestedDestinationFacilityId, parsed.requestedService, facilities, services);

  const draft: ReferralDraft = {
    reason: parsed.reason || reason,
    requestedService: parsed.requestedService,
    unresolvedService: parsed.unresolvedService,
    destinationFacilityId: verified.facilityId,
    destinationFacilityName: verified.facilityName,
    rejectedDestinationNote: verified.note,
    urgency: mergeUrgency(deterministic, parsed.urgency),
    supportingContext: parsed.supportingContext,
    clarificationNeeded: parsed.clarificationNeeded,
    clarificationQuestion: parsed.clarificationQuestion,
    confidence: parsed.confidence,
  };

  if (aiResult.provider === 'mock') {
    return { kind: 'mock', draft, notice: 'Demo AI mode — no real AI model was called.' };
  }

  return { kind: 'ai', draft, disclaimer: 'AI-generated draft — verify before sending.' };
}
