// CarePath AI safety guardrails.
//
// This file is intentionally just documentation-as-code: a single place that
// states what AI is never allowed to do in this application, so every future
// AI feature module can be reviewed against the same checklist. Enforcement
// of these rules lives in the deterministic code paths themselves (the
// reducer, careEngine.ts, the consent-gated render sites) — AI code must
// never be given the ability to call those paths directly.

/**
 * AI-generated content is advisory only. It must never:
 *  - modify `accessPermissions` (consent is only ever changed by the patient,
 *    via the existing ADD_PERMISSION action)
 *  - bypass or widen patient consent (an AI feature only ever sees data a
 *    human has already authorized for that exact reader — see payload.ts)
 *  - invent patient records, facility services, or hospital locations that
 *    are not present in AppState
 *  - produce or imply a diagnosis
 *  - override or soften emergency detection (careEngine.ts's deterministic
 *    emergency/urgency scan is always the floor — AI may only raise
 *    caution, never lower it)
 *  - automatically create or modify a referral, appointment, or care journey
 *    step — every dispatch of those reducer actions must originate from an
 *    explicit human action in the UI, never directly from an AI response
 */
export const AI_GUARDRAILS = [
  'no-consent-mutation',
  'no-consent-bypass',
  'no-fabricated-records',
  'no-fabricated-services-or-locations',
  'no-diagnosis',
  'no-emergency-override',
  'no-autonomous-referral',
  'no-autonomous-appointment-mutation',
  'no-autonomous-journey-mutation',
] as const;

export type AiGuardrail = (typeof AI_GUARDRAILS)[number];
