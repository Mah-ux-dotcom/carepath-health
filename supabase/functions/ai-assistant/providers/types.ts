// Provider-agnostic contract every AI backend implementation must satisfy.
// Swapping models/providers means adding a new file here and one line in
// providers/index.ts — nothing else in the function (or the frontend)
// needs to change.

export interface AiProviderResult {
  feature: string;
  provider: string;
  disclaimer: string;
  result: unknown;
}

export interface AiProvider {
  name: string;
  run(feature: string, payload: Record<string, unknown>): Promise<AiProviderResult>;
}

export const AI_DISCLAIMER = 'AI-generated — verify before acting.';
