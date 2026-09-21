// Care Journey Intelligence orchestration.
//
// The application's CareJourney state is authoritative, always. This
// module never dispatches anything — it has no access to `dispatch` at
// all, only ever reads a journey it's given and returns an explanation.
// The completed/current/pending/next-step facts it returns are ALWAYS
// computed directly from the real journey (deriveJourneyGroundTruth) —
// never from the AI, not even when the AI happens to agree. The AI's
// only possible contribution is the free-text `summary`, and even that
// is discarded unless it's internally consistent with the real state
// (see verifyCareJourneyClaims) — an AI that gets the facts wrong doesn't
// get to have its prose trusted either.

import type { CareJourney, CareJourneyStep } from '@/types';
import { callAiAssistant } from './client';
import type { CareIntentConfidence } from './careIntentSchema';
import { parseCareJourneyResult, verifyCareJourneyClaims, type RawCareJourneyResult } from './careJourneySchema';

export type CareJourneyAssistKind = 'ai' | 'mock' | 'fallback';

export interface JourneyStepRef {
  id: string;
  label: string;
}

export interface CareJourneyExplanation {
  /** Either AI-authored prose that passed verification, or a
   * deterministic fallback sentence — never untrusted AI text. */
  summary: string;
  /** Always the real, current journey — never from the AI. */
  completedSteps: JourneyStepRef[];
  currentStep: JourneyStepRef | null;
  pendingSteps: JourneyStepRef[];
  nextKnownAction: JourneyStepRef | null;
  clarificationNeeded: boolean;
  confidence: CareIntentConfidence;
}

export type CareJourneyAssistOutcome =
  | { kind: 'ai'; result: CareJourneyExplanation; disclaimer: string }
  | { kind: 'mock'; result: CareJourneyExplanation; notice: string }
  | { kind: 'fallback'; result: CareJourneyExplanation; reason: string };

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

interface JourneyGroundTruth {
  completed: JourneyStepRef[];
  current: JourneyStepRef | null;
  pending: JourneyStepRef[];
  next: JourneyStepRef | null;
  statusById: Map<string, CareJourneyStep['status']>;
}

/** The sole source of truth for what the journey actually looks like —
 * computed directly from CareJourney.steps, never from AI. */
function deriveJourneyGroundTruth(journey: CareJourney): JourneyGroundTruth {
  const toRef = (s: CareJourneyStep): JourneyStepRef => ({ id: s.id, label: s.label });
  const completed = journey.steps.filter((s) => s.status === 'done').map(toRef);
  const current = journey.steps.find((s) => s.status === 'current');
  const pending = journey.steps.filter((s) => s.status === 'upcoming').map(toRef);
  const statusById = new Map(journey.steps.map((s) => [s.id, s.status] as const));

  return {
    completed,
    current: current ? toRef(current) : null,
    pending,
    next: pending[0] ?? null,
    statusById,
  };
}

function buildDeterministicSummary(truth: JourneyGroundTruth): string {
  const parts: string[] = [];
  if (truth.completed.length > 0) {
    parts.push(`Completed so far: ${truth.completed.map((s) => s.label).join(', ')}.`);
  }
  if (truth.current) {
    parts.push(`You are currently at: ${truth.current.label}.`);
  }
  parts.push(truth.next ? `The next recorded step is: ${truth.next.label}.` : 'No next step has been recorded yet.');
  return parts.join(' ');
}

function outcomeFromGroundTruth(kind: CareJourneyAssistKind, truth: JourneyGroundTruth, summary: string, confidence: CareIntentConfidence, disclaimerOrNoticeOrReason: string): CareJourneyAssistOutcome {
  const result: CareJourneyExplanation = {
    summary,
    completedSteps: truth.completed,
    currentStep: truth.current,
    pendingSteps: truth.pending,
    nextKnownAction: truth.next,
    clarificationNeeded: false,
    confidence,
  };
  if (kind === 'ai') return { kind, result, disclaimer: disclaimerOrNoticeOrReason };
  if (kind === 'mock') return { kind, result, notice: disclaimerOrNoticeOrReason };
  return { kind: 'fallback', result, reason: disclaimerOrNoticeOrReason };
}

/** Minimal, already-authorized-by-the-caller journey payload sent to the
 * AI — no patient id/name, no unrelated facility/passport/referral data. */
export interface CareJourneyGroundingContext {
  title: string;
  steps: { id: string; label: string; status: CareJourneyStep['status']; date?: string; detail?: string }[];
}

export function buildCareJourneyGroundingContext(journey: CareJourney): CareJourneyGroundingContext {
  return {
    title: journey.title,
    steps: journey.steps.map((s) => ({ id: s.id, label: s.label, status: s.status, date: s.date, detail: s.detail })),
  };
}

function runFallback(truth: JourneyGroundTruth, reason: string): CareJourneyAssistOutcome {
  return outcomeFromGroundTruth('fallback', truth, buildDeterministicSummary(truth), 'medium', reason);
}

/**
 * Explains a patient's existing Care Journey. Never mutates it, never
 * creates anything — this function has no dispatch access at all. The
 * caller is responsible for consent/authorization (e.g. only calling
 * this for a provider when that provider actually holds a permission for
 * this patient) — this module has no way to enforce that itself since it
 * only ever sees the journey it's handed.
 */
export async function explainCareJourney(journey: CareJourney): Promise<CareJourneyAssistOutcome> {
  const truth = deriveJourneyGroundTruth(journey);

  if (journey.steps.length === 0) {
    return runFallback(truth, 'This journey has no recorded steps yet.');
  }

  const groundingContext = buildCareJourneyGroundingContext(journey);

  let aiResult;
  try {
    aiResult = await withTimeout(
      callAiAssistant({ feature: 'care-journey-assist', payload: { journey: groundingContext } }),
      REQUEST_TIMEOUT_MS,
    );
  } catch (err) {
    return runFallback(truth, err instanceof Error ? err.message : 'AI request failed.');
  }

  if (aiResult.status === 'unavailable' || aiResult.status === 'error') {
    return runFallback(truth, aiResult.reason);
  }

  const parsed: RawCareJourneyResult | null = parseCareJourneyResult(aiResult.data);
  if (!parsed) {
    return runFallback(truth, 'AI response did not match the expected structured format.');
  }

  if (!verifyCareJourneyClaims(parsed, truth.statusById)) {
    // The AI referenced a step that doesn't exist, or mislabeled a real
    // step's status (e.g. called a pending step "completed") — its prose
    // cannot be trusted either, so discard the whole response.
    return runFallback(truth, "The AI's response did not match the recorded journey state.");
  }

  const kind: CareJourneyAssistKind = aiResult.provider === 'mock' ? 'mock' : 'ai';
  const label = kind === 'mock' ? 'Demo AI mode — no real AI model was called.' : 'AI-assisted explanation — based only on your recorded care journey.';
  return outcomeFromGroundTruth(kind, truth, parsed.summary, parsed.confidence, label);
}
