// Anthropic provider skeleton.
//
// Phase 0 scope: plumbing only. The API key is read from a server-side
// secret (Deno.env — set via `supabase secrets set AI_API_KEY=...`) and
// NEVER returned to the caller or logged. Actual per-feature prompts and
// response parsing are intentionally not implemented yet — that lands with
// each feature in a later phase, per the CarePath AI integration plan.
// Until then this provider degrades to a clearly-labeled "not implemented"
// result rather than throwing, so flipping AI_PROVIDER=anthropic early
// cannot break the app.

import { AI_DISCLAIMER, type AiProvider, type AiProviderResult } from './types.ts';

export function anthropicProvider(): AiProvider {
  const apiKey = Deno.env.get('AI_API_KEY');
  const model = Deno.env.get('AI_MODEL') ?? 'claude-sonnet-5';

  return {
    name: 'anthropic',
    async run(feature, _payload): Promise<AiProviderResult> {
      if (!apiKey) {
        return {
          feature,
          provider: 'anthropic',
          disclaimer: AI_DISCLAIMER,
          result: { note: 'AI_API_KEY secret is not set. Falling back to an unavailable result.' },
        };
      }

      // Intentionally not implemented in Phase 0 — see module header.
      // When implemented, this must call the model with only `payload`
      // (already minimized/authorized by the frontend), never log
      // `payload` contents, and return a structured result the frontend
      // types (src/lib/ai/types.ts) already know how to render as advisory
      // "AI-generated — verify before acting." content.
      void model;
      return {
        feature,
        provider: 'anthropic',
        disclaimer: AI_DISCLAIMER,
        result: { note: `Anthropic provider for feature "${feature}" is not implemented yet (Phase 0 scaffold).` },
      };
    },
  };
}
