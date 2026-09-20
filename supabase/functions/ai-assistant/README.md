# ai-assistant Edge Function

Server-side AI proxy for CarePath. This is where the AI provider API key
lives — it is **never** shipped to the frontend bundle.

## Phase 0 status

This function is transport + provider-selection scaffolding only. It does
not implement any feature-specific prompts yet. With no secrets configured
it runs in `mock` mode and returns a clearly-labeled stub result, so the
frontend AI client always gets a clean response shape to build against.

## Request contract

```json
POST /functions/v1/ai-assistant
{
  "feature": "summary-assist",   // one of the KNOWN_FEATURES in index.ts
  "payload": { ... }             // already minimized/authorized by the caller
}
```

Response (always one of):

```json
{ "status": "ok", "data": ..., "disclaimer": "AI-generated — verify before acting.", "provider": "mock" }
{ "status": "error", "reason": "..." }
```

## Deploying

Requires a Supabase project (`supabase init` / `supabase link` if not
already set up for this repo).

```sh
supabase functions deploy ai-assistant
```

## Configuration (server-side secrets — never in the frontend)

```sh
supabase secrets set AI_PROVIDER=anthropic
supabase secrets set AI_API_KEY=sk-...
supabase secrets set AI_MODEL=claude-sonnet-5
```

Omitting all three leaves the function in safe `mock` mode.

## Frontend configuration

The frontend only ever needs the public Supabase project URL and anon key
(see `.env.example` at the repo root) — it never sees `AI_API_KEY`.

## Adding a provider

Add a new file under `providers/` implementing the `AiProvider` interface
from `providers/types.ts`, then add one case to the switch in
`providers/index.ts`. No changes needed anywhere else, including the
frontend.

## Logging policy

`index.ts` logs only the feature name and the number of payload keys —
never the payload contents, which may contain patient-authorized health
information. Keep this invariant when implementing real provider calls:
do not `console.log` the payload, the prompt, or the raw model response.
