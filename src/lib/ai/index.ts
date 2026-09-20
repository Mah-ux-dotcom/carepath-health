// Public surface of the CarePath AI infrastructure module.
// Feature-specific modules (Phase 1+) should import from here rather than
// reaching into individual files, so the provider/transport can change
// without touching call sites.

export { callAiAssistant, isAiBackendConfigured } from './client';
export { buildAuthorizedPassportPayload, type AuthorizedPassportPayload } from './payload';
export { AI_GUARDRAILS, type AiGuardrail } from './guardrails';
export { parsePatientSummaryResult, type PatientSummaryResult } from './summarySchema';
export {
  requestPatientSummary,
  type PatientSummaryOutcome,
  type SummaryAssistContext,
  type ActiveReferralSummary,
} from './summaryAssist';
export {
  AI_DISCLAIMER,
  type AiFeature,
  type AiRequest,
  type AiResult,
  type AiSuccessResult,
  type AiUnavailableResult,
  type AiErrorResult,
} from './types';
