// CarePath AI infrastructure — shared types.
//
// These types define the contract between the frontend and the server-side
// AI proxy (a Supabase Edge Function — see supabase/functions/ai-assistant).
// No AI provider secret ever crosses this boundary: the frontend only ever
// sends already-authorized, feature-scoped payloads and receives advisory,
// clearly-labeled results.

/** Every AI-assisted surface CarePath plans to add. Adding a feature here
 * does not enable it — each one is wired up independently in a later phase. */
export type AiFeature =
  | 'care-intent-assist'
  | 'summary-assist'
  | 'referral-draft-assist'
  | 'journey-narrator'
  | 'navigation-assistant';

/** Request sent to the ai-assistant Edge Function. `payload` must already be
 * minimized to only what the caller is authorized to see — see
 * `src/lib/ai/payload.ts`. The client never accepts a raw AppState/passport. */
export interface AiRequest {
  feature: AiFeature;
  payload: Record<string, unknown>;
}

export const AI_DISCLAIMER = 'AI-generated — verify before acting.';

export interface AiSuccessResult {
  status: 'ok';
  data: unknown;
  disclaimer: string;
  /** Which provider actually produced this result ('mock' when unconfigured). */
  provider: string;
}

export interface AiUnavailableResult {
  status: 'unavailable';
  reason: string;
}

export interface AiErrorResult {
  status: 'error';
  reason: string;
}

/** Every AI call resolves to one of these — callers must handle all three
 * and must never treat 'unavailable' or 'error' as a reason to fail the
 * underlying deterministic workflow. */
export type AiResult = AiSuccessResult | AiUnavailableResult | AiErrorResult;
