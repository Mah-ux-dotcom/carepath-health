// Safe default provider. Used whenever AI_PROVIDER is unset or explicitly
// "mock" — including the out-of-the-box state of this repo, which ships
// with no AI credentials at all. Guarantees the Edge Function (and
// therefore the whole app) works with zero configuration.

import { AI_DISCLAIMER, type AiProvider, type AiProviderResult } from './types.ts';

export function mockProvider(): AiProvider {
  return {
    name: 'mock',
    async run(feature, _payload): Promise<AiProviderResult> {
      return {
        feature,
        provider: 'mock',
        disclaimer: AI_DISCLAIMER,
        result: {
          note: 'AI is not configured in this environment. This is a stub response, not real model output.',
        },
      };
    },
  };
}
