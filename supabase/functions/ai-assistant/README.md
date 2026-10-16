# ai-assistant Edge Function

Server-side AI proxy for CarePath. This is where the AI provider API key
lives — it is **never** shipped to the frontend bundle.

## Status

Phase 0 added transport + provider-selection scaffolding with no
feature-specific prompts. Phase 1 implemented `summary-assist` (the
provider-side "AI Copilot" patient-record summarizer). Phase 2 implemented
`care-intent-assist` (the patient-side Care Navigator's natural-language
interpretation). Phase 3 implemented `referral-draft-assist` (the
provider-side Referral Drafting Assistant). Phase 4 implemented
`navigation-qa` (the grounded Hospital Navigation Q&A assistant). Phase 5
implements `care-journey-assist` (the Care Journey narrator) — see
`features/careJourneyAssist.ts`. All five features are now implemented;
this is the final planned feature — `KNOWN_FEATURES` has no more
unimplemented entries.

With no secrets configured, this function runs in `mock` mode: for every
implemented feature it returns a deterministically templated structured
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

## `navigation-qa` authorization boundary and safety

The frontend sends `{ question, facility }` only — `facility` is the
minimal grounding context built by
`buildNavigationGroundingContext()` (facility name, navigable canonical
service categories, department/location id+name+building+floor+room, and
where the facility's one curated route ends). No patient data of any
kind — no Health Passport, no patient ID/name, no referrals — is ever
part of this feature's payload, and there is no consent gate to bypass
because navigation data isn't patient data in the first place.

The response schema (`navigationQaSchema.ts`) is deliberately narrower
than every other feature's: it has no `routeSteps`, `building`, `floor`,
`room`, `distance`, or `travelTime` field at all, so a model can't supply
route/location details even if it tried — those keys are simply never
read. The model may only claim WHICH canonical destination (a
`destinationType` + `destinationId`) the question is about.
`navigationQaAssist.ts`'s `resolveDestination()` independently re-derives
that claim against the live `facility.departments` /
`facility.locations` arrays; a `destinationId` that doesn't exist is
rejected outright (treated exactly like "unknown"), and
`buildRouteSteps()` is the only thing that ever produces the displayed
route, built entirely from the facility's own recorded fields (or its one
curated `navigationRoute` verbatim when it already ends at the resolved
destination) — never from anything the AI said.

## `care-journey-assist` authorization boundary and safety

The frontend sends `{ journey: { title, steps } }` only —
`buildCareJourneyGroundingContext()` maps one existing `CareJourney` to
its title and steps (`id`, `label`, `status`, `date`, `detail`). No
patient id or name, no unrelated Health Passport/referral/facility data.
Callers are responsible for only ever handing this function a journey
the current viewer is already authorized to see (the provider-side call
site only invokes it when that provider holds a real
`accessPermissions` grant for that patient — the same Phase 0 gate every
other provider-facing feature uses); the module itself has no state
access to enforce that on its own.

This is the strictest authority boundary of any feature so far: the
completed/current/pending/next-step facts shown in the UI are **always**
computed directly from the real journey
(`careJourneyAssist.ts`'s `deriveJourneyGroundTruth`) — never from the
AI, not even when the AI happens to agree. The model's
`completedSteps`/`currentStep`/`pendingSteps`/`nextKnownAction` fields
exist only so `verifyCareJourneyClaims()` can cross-check them against
that ground truth; if the model references a step id that doesn't exist,
or claims a status a step doesn't actually have (e.g. calling a pending
referral "completed"), its entire response — including its `summary`
prose — is discarded and the deterministic fallback explanation is used
instead. No code here or in the frontend has any way to create a
referral/appointment, complete a journey step, or otherwise mutate
`AppState` — this feature only ever reads a journey and returns text.
