// CarePath AI proxy — Supabase Edge Function.
//
// Phase 0 scope: this is transport + provider-selection infrastructure
// only. It does not implement any real feature-specific AI behavior yet
// (see providers/anthropic.ts). Its job is to give the frontend a safe,
// server-side place to eventually call an LLM without ever shipping a
// provider API key to the browser.
//
// Deploy with: supabase functions deploy ai-assistant
// Configure with: supabase secrets set AI_PROVIDER=anthropic AI_API_KEY=... AI_MODEL=...
// (omit all three and this function safely runs in mock mode)

import { corsHeaders } from './cors.ts';
import { getProvider } from './providers/index.ts';

// Mirrors src/lib/ai/types.ts's AiFeature union. Kept as a local literal
// list (rather than importing across the frontend/function boundary) so
// this function stays a self-contained, independently deployable unit.
const KNOWN_FEATURES = [
  'care-intent-assist',
  'summary-assist',
  'referral-draft-assist',
  'journey-narrator',
  'navigation-assistant',
];

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return json({ status: 'error', reason: 'Method not allowed' }, 405);
  }

  let body: { feature?: unknown; payload?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ status: 'error', reason: 'Invalid JSON body' }, 400);
  }

  const { feature, payload } = body ?? {};

  if (typeof feature !== 'string' || !KNOWN_FEATURES.includes(feature)) {
    return json({ status: 'error', reason: 'Unknown or missing "feature".' }, 400);
  }

  const safePayload = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;

  // Log only metadata — never the payload, which may contain
  // patient-authorized health information.
  console.log(`[ai-assistant] feature=${feature} payloadKeys=${Object.keys(safePayload).length} at=${new Date().toISOString()}`);

  try {
    const provider = getProvider();
    const providerResult = await provider.run(feature, safePayload);
    // Shape matches the frontend's AiSuccessResult (src/lib/ai/types.ts)
    // exactly: { status, data, disclaimer, provider }.
    return json(
      {
        status: 'ok',
        data: providerResult.result,
        disclaimer: providerResult.disclaimer,
        provider: providerResult.provider,
      },
      200,
    );
  } catch (err) {
    console.error(`[ai-assistant] provider error feature=${feature}`, err instanceof Error ? err.message : 'unknown error');
    return json({ status: 'error', reason: 'AI provider request failed.' }, 502);
  }
});
