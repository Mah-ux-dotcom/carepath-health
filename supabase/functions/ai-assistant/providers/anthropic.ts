// Anthropic provider.
//
// The API key is read from a server-side secret (Deno.env — set via
// `supabase secrets set AI_API_KEY=...`) and NEVER returned to the caller
// or logged. Only "summary-assist" is implemented in Phase 1; every other
// feature intentionally degrades to a clearly-labeled "not implemented"
// result rather than throwing, so enabling this provider early cannot
// break the app for features that haven't shipped yet.

import { AI_DISCLAIMER, type AiProvider, type AiProviderResult } from './types.ts';
import { SUMMARY_ASSIST_SYSTEM_PROMPT, buildSummaryUserMessage } from '../features/summaryAssist.ts';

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

      if (feature !== 'summary-assist') {
        // Intentionally not implemented in Phase 1 — see module header.
        return {
          feature,
          provider: 'anthropic',
          disclaimer: AI_DISCLAIMER,
          result: { note: `Anthropic provider for feature "${feature}" is not implemented yet.` },
        };
      }

      const userMessage = buildSummaryUserMessage(payload);

      // NOTE: never log `payload`, `userMessage`, or the raw model response —
      // all may contain patient-authorized health information.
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
          system: SUMMARY_ASSIST_SYSTEM_PROMPT,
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
        // the frontend's parsePatientSummaryResult() re-validates this
        // regardless and falls back to the deterministic summarizer if so.
        result: parsed,
      };
    },
  };
}
