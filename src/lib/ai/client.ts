// CarePath AI infrastructure — frontend client.
//
// This is the ONLY file in the frontend allowed to talk to the AI backend.
// It never holds an AI provider API key — it calls a Supabase Edge Function
// (see supabase/functions/ai-assistant) using the public Supabase URL/anon
// key, the same pair every Supabase frontend ships with. The Edge Function
// is where the real provider secret lives, server-side only.
//
// If the frontend isn't configured with a Supabase project (no
// VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY — the default state of this
// repo today), every call resolves to an 'unavailable' result instead of
// throwing, so the rest of the app keeps working with zero AI features.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AiRequest, AiResult } from './types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const AI_FUNCTION_NAME = 'ai-assistant';

let cachedClient: SupabaseClient | null = null;

function getClient(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return cachedClient;
}

/** True once a Supabase project is configured. Does not guarantee the
 * Edge Function itself has a model provider/API key configured — that
 * failure mode is handled server-side and still returns a clean result. */
export function isAiBackendConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

/**
 * Calls the ai-assistant Edge Function with an already-authorized,
 * feature-scoped payload. Always resolves — never throws — so callers can
 * treat every outcome ('ok' | 'unavailable' | 'error') as normal control
 * flow rather than needing try/catch around deterministic app logic.
 */
export async function callAiAssistant(request: AiRequest): Promise<AiResult> {
  const client = getClient();

  if (!client) {
    return {
      status: 'unavailable',
      reason: 'AI backend is not configured in this environment (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY missing).',
    };
  }

  try {
    const { data, error } = await client.functions.invoke(AI_FUNCTION_NAME, { body: request });

    if (error) {
      return { status: 'error', reason: error.message ?? 'AI request failed.' };
    }
    if (!data) {
      return { status: 'unavailable', reason: 'AI service returned no data.' };
    }
    return data as AiResult;
  } catch (err) {
    return {
      status: 'error',
      reason: err instanceof Error ? err.message : 'Unknown AI client error.',
    };
  }
}
