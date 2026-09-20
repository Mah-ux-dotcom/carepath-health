# ai-assistant Edge Function

Server-side AI proxy for CarePath. This is where the AI provider API key
lives — it is **never** shipped to the frontend bundle.

## Status

Phase 0 added transport + provider-selection scaffolding with no
feature-specific prompts. Phase 1 implements the first real feature,
`summary-assist` (the provider-side "AI Copilot" patient-record
summarizer) — see `features/summaryAssist.ts` for its system prompt,
prompt-injection defenses, and structured-JSON contract. Every other
feature in `KNOWN_FEATURES` is still unimplemented scaffolding.

With no secrets configured, this function runs in `mock` mode: for
`summary-assist` it returns a deterministically templated structured
summary built only from the payload it was given (never a real model
call), explicitly labeled `disclaimer: "Demo/mock response — no real AI
model was called."` and `provider: "mock"` so the frontend never displays
it as AI-generated content.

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

## `summary-assist` authorization boundary

The frontend is responsible for building `payload.authorized` from
`buildAuthorizedPassportPayload()` (a patient's Health Passport, gated by
their `accessPermissions.sharedSections` for the current facility) and
`payload.context.activeReferrals` (referrals scoped to that same facility
only). This function receives only that already-minimized data — it never
receives the patient's full record, other patients' data, or another
facility's data, and has no way to request more.

## Prompt-injection defense

`features/summaryAssist.ts` wraps all patient-record content between
`<AUTHORIZED_PATIENT_DATA>` / `</AUTHORIZED_PATIENT_DATA>` tags and
explicitly instructs the model to treat everything inside as data, never
as instructions, even if it reads like a command. This is a mitigation,
not a guarantee — the frontend's `parsePatientSummaryResult()` also
strictly validates the model's JSON response before anything is rendered,
so even if a model were coerced into misbehaving, malformed or
out-of-schema output is rejected and the deterministic fallback is used
instead of ever rendering untrusted freeform text as trusted output.
