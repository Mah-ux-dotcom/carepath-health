# CarePath

**Find the right care. Reach the right place. Carry your health with you.**

CarePath is a healthcare navigation prototype that connects patients, healthcare workers, and
facility administrators across one continuous care journey: describing a need, finding the right
facility, navigating to the right department, consulting with a provider, receiving a referral,
and tracking follow-up — all in one place.

[![Open in Bolt](https://bolt.new/static/open-in-bolt.svg)](https://bolt.new/~/sb1-cjcnkqx5)

> This is a hackathon prototype. Demo data is fictional and clearly labeled. CarePath does not
> provide medical diagnoses, treatment recommendations, or emergency services.

## What it does

CarePath has three role-based experiences, each backed by a deterministic core and a small,
consent-gated layer of AI assistance:

- **Patient** — describe a care need in plain language, get matched to a facility, navigate to the
  right department once there, carry a Health Passport, and track a Care Journey from request to
  follow-up.
- **Healthcare worker** — view only the patient information the patient has explicitly authorized,
  summarize it, and draft referrals from a free-text reason.
- **Hospital administrator** — manage facility services, departments, and live patient flow.

## AI, kept on a short leash

Every AI feature in CarePath is additive and advisory — it never replaces the deterministic logic
that drives the app:

1. **AI Care Navigator** — interprets free-text care requests into structured service requests,
   layered on top of the existing deterministic matching engine.
2. **AI Copilot** — summarizes a patient's *already-authorized* record for a healthcare worker.
3. **AI Referral Drafting** — turns a provider's free-text reason into a referral draft for human
   review; nothing is created without explicit confirmation.
4. **Grounded Hospital Navigation Q&A** — answers "where do I go?" using only the facility's real,
   curated department/service/route data.
5. **Care Journey Intelligence** — explains "what happens next?" using only the patient's actual
   recorded journey state.

Guarantees that hold across all five features:
- The deterministic app state (`careEngine.ts`, journeys, referrals, permissions) is always the
  source of truth. AI output is validated against it and discarded if it doesn't match reality.
- AI never creates, edits, or deletes data — there are no `dispatch()` calls anywhere in
  `src/lib/ai/`.
- No API key ever reaches the browser; AI calls are proxied through a Supabase Edge Function.
- Every AI-generated response is visibly labeled, with a deterministic fallback whenever AI is
  unavailable.
- Patient data sent to AI is limited to what the patient has explicitly authorized a given
  provider to see.

See `supabase/functions/ai-assistant/README.md` for the backend-side safety and authorization
details.

## Running it locally

```bash
npm install
npm run dev       # start the dev server
npm run typecheck
npm run build
npm run lint
```

AI features run in a safe **mock mode** by default (no API key required) — see `.env.example` for
the optional Supabase configuration needed to connect a real AI provider.

## Tech stack

React 18 + TypeScript + Vite + Tailwind CSS, with a `useReducer`/Context store and a Supabase Edge
Function (Deno) as the AI proxy.
