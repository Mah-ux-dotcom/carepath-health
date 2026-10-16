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
  CANONICAL_SERVICE_CATEGORIES,
  canonicalizeServiceCategory,
  parseCareIntentResult,
  parseRawCareIntentResult,
  normalizeCareIntentResult,
  type CareIntentResult,
  type RawCareIntentResult,
  type CareIntentUrgency,
  type CarePatientType,
  type CareIntentConfidence,
} from './careIntentSchema';
export {
  interpretCareRequestWithAi,
  deterministicFloor,
  mergeUrgency,
  type CareNavigatorOutcome,
  type CareNavigatorKind,
} from './careIntentAssist';
export {
  parseReferralDraftResult,
  parseRawReferralDraftResult,
  normalizeReferralDraftResult,
  type ReferralDraftResult,
  type RawReferralDraftResult,
} from './referralDraftSchema';
export {
  requestReferralDraft,
  type ReferralDraft,
  type ReferralDraftOutcome,
  type ReferralDraftKind,
  type AvailableDestination,
} from './referralDraftAssist';
export {
  parseNavigationAnswerResult,
  parseRawNavigationAnswerResult,
  canonicalizeNavigationServiceId,
  type RawNavigationAnswerResult,
  type NavDestinationType,
} from './navigationQaSchema';
export {
  askNavigationQuestion,
  buildNavigationGroundingContext,
  resolveDestination,
  buildRouteSteps,
  type NavigationAnswer,
  type NavigationQaOutcome,
  type NavigationQaKind,
  type NavigationGroundingContext,
} from './navigationQaAssist';
export {
  parseCareJourneyResult,
  parseRawCareJourneyResult,
  verifyCareJourneyClaims,
  type RawCareJourneyResult,
} from './careJourneySchema';
export {
  explainCareJourney,
  buildCareJourneyGroundingContext,
  type CareJourneyExplanation,
  type CareJourneyAssistOutcome,
  type CareJourneyAssistKind,
  type JourneyStepRef,
  type CareJourneyGroundingContext,
} from './careJourneyAssist';
export {
  AI_DISCLAIMER,
  type AiFeature,
  type AiRequest,
  type AiResult,
  type AiSuccessResult,
  type AiUnavailableResult,
  type AiErrorResult,
} from './types';
