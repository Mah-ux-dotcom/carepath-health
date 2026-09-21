// Anthropic provider.
//
// The API key is read from a server-side secret (Deno.env — set via
// `supabase secrets set AI_API_KEY=...`) and NEVER returned to the caller
// or logged. Only the features listed in IMPLEMENTED_FEATURES below are
// implemented; every other feature intentionally degrades to a
// clearly-labeled "not implemented" result rather than throwing, so
// enabling this provider early cannot break the app for features that
// haven't shipped yet.

import { AI_DISCLAIMER, type AiProvider, type AiProviderResult } from './types.ts';
import { SUMMARY_ASSIST_SYSTEM_PROMPT, buildSummaryUserMessage } from '../features/summaryAssist.ts';
import { CARE_INTENT_SYSTEM_PROMPT, buildCareIntentUserMessage } from '../features/careIntentAssist.ts';
import { REFERRAL_DRAFT_SYSTEM_PROMPT, buildReferralDraftUserMessage } from '../features/referralDraftAssist.ts';
import { NAVIGATION_QA_SYSTEM_PROMPT, buildNavigationQaUserMessage } from '../features/navigationQa.ts';
import { CARE_JOURNEY_SYSTEM_PROMPT, buildCareJourneyUserMessage } from '../features/careJourneyAssist.ts';

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

/** The model may still wrap its JSON in prose or fences despite
 * instructions not to. Extract the first top-level JSON object rather than
 * assuming the whole string is clean JSON. Returns null (never throws) on
 * failure so the caller can fall back safely. */
function extractJson(text: string): unknown {
  try {
    return JSON.parse(text.trim());
  } catch {
    // fall through to substring extraction
  }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

/** Feature -> (system prompt, user message builder). Every implemented
 * feature shares the same call/parse mechanics below; adding a new one is
 * just adding an entry here. */
const IMPLEMENTED_FEATURES: Record<string, { systemPrompt: string; buildUserMessage: (payload: Record<string, unknown>) => string }> = {
  'summary-assist': { systemPrompt: SUMMARY_ASSIST_SYSTEM_PROMPT, buildUserMessage: buildSummaryUserMessage },
  'care-intent-assist': { systemPrompt: CARE_INTENT_SYSTEM_PROMPT, buildUserMessage: buildCareIntentUserMessage },
  'referral-draft-assist': { systemPrompt: REFERRAL_DRAFT_SYSTEM_PROMPT, buildUserMessage: buildReferralDraftUserMessage },
  'navigation-qa': { systemPrompt: NAVIGATION_QA_SYSTEM_PROMPT, buildUserMessage: buildNavigationQaUserMessage },
  'care-journey-assist': { systemPrompt: CARE_JOURNEY_SYSTEM_PROMPT, buildUserMessage: buildCareJourneyUserMessage },
};

export function anthropicProvider(): AiProvider {
  const apiKey = Deno.env.get('AI_API_KEY');
  const model = Deno.env.get('AI_MODEL') ?? 'claude-sonnet-5';

  return {
    name: 'anthropic',
    async run(feature, payload): Promise<AiProviderResult> {
      if (!apiKey) {
        return {
          feature,
          provider: 'anthropic',
          disclaimer: AI_DISCLAIMER,
          result: { note: 'AI_API_KEY secret is not set. Falling back to an unavailable result.' },
        };
      }

      const impl = IMPLEMENTED_FEATURES[feature];
      if (!impl) {
        // Intentionally not implemented yet — see module header.
        return {
          feature,
          provider: 'anthropic',
          disclaimer: AI_DISCLAIMER,
          result: { note: `Anthropic provider for feature "${feature}" is not implemented yet.` },
        };
      }

      const userMessage = impl.buildUserMessage(payload);

      // NOTE: never log `payload`, `userMessage`, or the raw model response —
      // all may contain patient-authorized health information or the
      // patient's own free-text request.
      const response = await fetch(ANTHROPIC_API_URL, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': ANTHROPIC_VERSION,
        },
        body: JSON.stringify({
          model,
          max_tokens: 1024,
          system: impl.systemPrompt,
          messages: [{ role: 'user', content: userMessage }],
        }),
      });

      if (!response.ok) {
        throw new Error(`Anthropic API request failed with status ${response.status}`);
      }

      const body = await response.json();
      const text: string = body?.content?.[0]?.text ?? '';
      const parsed = extractJson(text);

      return {
        feature,
        provider: 'anthropic',
        disclaimer: AI_DISCLAIMER,
        // May be null if the model's response couldn't be parsed as JSON —
        // the frontend's schema validators re-check this regardless and
        // fall back to the deterministic implementation if so.
        result: parsed,
      };
    },
  };
}
