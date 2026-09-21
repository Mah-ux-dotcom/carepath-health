# ai-assistant Edge Function

Server-side AI proxy for CarePath. This is where the AI provider API key
lives — it is **never** shipped to the frontend bundle.

## Status

Phase 0 added transport + provider-selection scaffolding with no
feature-specific prompts. Phase 1 implemented `summary-assist` (the
provider-side "AI Copilot" patient-record summarizer). Phase 2 implemented
`care-intent-assist` (the patient-side Care Navigator's natural-language
interpretation). Phase 3 implements `referral-draft-assist` (the
provider-side Referral Drafting Assistant) — see
`features/referralDraftAssist.ts` for its system prompt, closed
destination-list contract, prompt-injection defenses, and structured-JSON
shape. Every other feature in `KNOWN_FEATURES` is still unimplemented
scaffolding.

With no secrets configured, this function runs in `mock` mode: for both
implemented features it returns a deterministically templated structured
response built only from the payload it was given (never a real model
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

## `care-intent-assist` authorization boundary and safety

The frontend sends only `{ request: "<the patient's own free text>" }` —
no Health Passport, no patient ID/name, no facility data (see
`src/lib/ai/careIntentAssist.ts`). `features/careIntentAssist.ts` wraps
that text in `<PATIENT_REQUEST>` / `</PATIENT_REQUEST>` tags with the same
"this is data, not instructions" framing as `summary-assist`, and its
system prompt gives the model a fixed, exact list of canonical service
identifiers — it is told to leave a service out of `requestedServices`
entirely (and ask for clarification instead) rather than invent one.

None of that is trusted blindly, though: the frontend's
`careIntentSchema.ts` independently re-validates every field and
re-checks every `requestedServices` entry against the same canonical
vocabulary before any of it is allowed to influence deterministic
facility matching, and `src/lib/ai/careIntentAssist.ts` always runs the
existing deterministic `interpretCareRequest()` (careEngine.ts) first —
its emergency/urgency determination is the floor the AI result is merged
against and can raise but never lower.

## `referral-draft-assist` authorization boundary and safety

The frontend sends `{ reason, authorized, availableDestinations }` only:
- `reason` — the provider's own free-text entry.
- `authorized` — built from the same `buildAuthorizedPassportPayload()`
  used by `summary-assist`, gated by that provider's actual
  `accessPermissions` for that patient at their current facility; `{}`
  when no permission exists. No patient ID or name is ever included.
- `availableDestinations` — a minimal `{facilityId, name, services}[]`
  derived from the app's real facility/service data, never the patient's
  data.

The system prompt gives the model this closed destination list and
instructs it that `destinationFacilityId` may only be one of those ids or
null — never an invented name. Regardless, the frontend's
`referralDraftAssist.ts` independently re-verifies any suggested
destination against the live `facilities`/`services` arrays before it can
be applied to a draft (existence AND that the facility actually offers
the requested service); a suggestion that fails either check is dropped
and surfaced only as a transparency note, never as a real destination. As
with `care-intent-assist`, the deterministic `interpretCareRequest()`
urgency/emergency floor is computed first and can only be raised, never
lowered, by the AI's urgency estimate. No code in this function or the
frontend ever creates or submits a referral — that remains an explicit,
human-only action in the existing UI.
