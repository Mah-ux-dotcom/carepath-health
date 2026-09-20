// Safe default provider. Used whenever AI_PROVIDER is unset or explicitly
// "mock" — including the out-of-the-box state of this repo, which ships
// with no AI credentials at all. Guarantees the Edge Function (and
// therefore the whole app) works with zero configuration.
//
// Every response here is deterministically templated from the payload it
// was given — never a real model call — and is explicitly labeled as such
// so the frontend never mislabels it "AI-generated."

import type { AiProvider, AiProviderResult } from './types.ts';
import { buildMockStructuredSummary } from '../features/summaryAssist.ts';

const MOCK_NOTICE = 'Demo/mock response — no real AI model was called.';

export function mockProvider(): AiProvider {
  return {
    name: 'mock',
    async run(feature, payload): Promise<AiProviderResult> {
      if (feature === 'summary-assist') {
        return {
          feature,
          provider: 'mock',
          disclaimer: MOCK_NOTICE,
          result: buildMockStructuredSummary(payload),
        };
      }

      return {
        feature,
        provider: 'mock',
        disclaimer: MOCK_NOTICE,
        result: {
          note: 'AI is not configured in this environment. This is a stub response, not real model output.',
        },
      };
    },
  };
}
