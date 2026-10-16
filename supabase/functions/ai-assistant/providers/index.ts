// Provider selection. Controlled entirely by the AI_PROVIDER server-side
// secret/env var — the frontend never chooses or knows which provider
// served a request beyond the `provider` field in the response.

import type { AiProvider } from './types.ts';
import { mockProvider } from './mock.ts';
import { anthropicProvider } from './anthropic.ts';

export function getProvider(): AiProvider {
  const name = Deno.env.get('AI_PROVIDER') ?? 'mock';

  switch (name) {
    case 'anthropic':
      return anthropicProvider();
    case 'mock':
      return mockProvider();
    default:
      // Unknown provider configured — fail safe to mock rather than
      // erroring the whole function.
      return mockProvider();
  }
}
