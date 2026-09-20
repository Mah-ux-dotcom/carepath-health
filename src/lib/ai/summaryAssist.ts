// "AI Copilot" patient-summary feature module.
//
// This is the only place that decides between three possible outcomes for
// a summary request: a real AI result, a mock/demo result, or the existing
// deterministic summarizePatientRecord() fallback. The UI component never
// makes that decision itself — it just renders whichever outcome comes
// back, so it can't accidentally label a fallback as "AI-generated."

import { summarizePatientRecord } from '@/lib/careEngine';
import type { HealthPassport } from '@/types';
import { callAiAssistant } from './client';
import { parsePatientSummaryResult, type PatientSummaryResult } from './summarySchema';

/** Minimal, already facility-scoped referral info — no patient identifiers,
 * since the request is already patient-scoped by the caller. */
export interface ActiveReferralSummary {
  requiredService: string;
  reason: string;
  status: string;
  priority: string;
}

export interface SummaryAssistContext {
  reasonForVisit?: string;
  activeReferrals: ActiveReferralSummary[];
}

export type PatientSummaryOutcome =
  | { kind: 'ai'; data: PatientSummaryResult; disclaimer: string }
  | { kind: 'mock'; data: PatientSummaryResult; notice: string }
  | { kind: 'fallback'; text: string; reason: string };

const REQUEST_TIMEOUT_MS = 15000;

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
 * Requests a structured patient summary.
 *
 * `authorizedPayload` and `context` are the ONLY things sent over the
 * network — both must already be built from consent-gated data (see
 * buildAuthorizedPassportPayload and the facility-scoped referral filter
 * in ProviderViews.tsx). `deterministicPassport`/`sharedSections`/`reason`
 * are used only locally, to render the existing deterministic fallback —
 * they never leave the browser as part of this function's own network call.
 */
export async function requestPatientSummary(params: {
  authorizedPayload: Record<string, unknown>;
  context: SummaryAssistContext;
  deterministicPassport: HealthPassport;
  sharedSections: string[];
}): Promise<PatientSummaryOutcome> {
  const { authorizedPayload, context, deterministicPassport, sharedSections } = params;

  const runFallback = (reason: string): PatientSummaryOutcome => ({
    kind: 'fallback',
    text: summarizePatientRecord(deterministicPassport, sharedSections, { reason: context.reasonForVisit }),
    reason,
  });

  let aiResult;
  try {
    aiResult = await withTimeout(
      callAiAssistant({ feature: 'summary-assist', payload: { authorized: authorizedPayload, context } }),
      REQUEST_TIMEOUT_MS,
    );
  } catch (err) {
    return runFallback(err instanceof Error ? err.message : 'AI request failed.');
  }

  if (aiResult.status === 'unavailable' || aiResult.status === 'error') {
    return runFallback(aiResult.reason);
  }

  const parsed = parsePatientSummaryResult(aiResult.data);
  if (!parsed) {
    return runFallback('AI response did not match the expected structured format.');
  }

  if (aiResult.provider === 'mock') {
    return { kind: 'mock', data: parsed, notice: 'Demo/mock response — no real AI model was called.' };
  }

  return { kind: 'ai', data: parsed, disclaimer: aiResult.disclaimer };
}
