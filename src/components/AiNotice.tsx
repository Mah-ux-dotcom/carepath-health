// Presentational building blocks for AI-assisted surfaces.
//
// All AI features should reuse these instead of inventing their own
// labeling, so "AI-generated — verify before acting." (and its mock/
// fallback counterparts) always reads identically across the app.

import { Sparkles, CloudOff, AlertTriangle, FlaskConical } from 'lucide-react';
import { AI_DISCLAIMER } from '@/lib/ai/types';

/** Small badge to place next to genuine, real-model AI-generated content.
 * Never place this next to a mock or deterministic-fallback result. */
export function AiDisclaimerBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200">
      <Sparkles className="w-3 h-3" />
      {AI_DISCLAIMER}
    </span>
  );
}

/** Badge for a demo/mock backend response — explicitly NOT claiming the
 * content came from a real model. */
export function AiMockBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-violet-50 text-violet-700 border border-violet-200">
      <FlaskConical className="w-3 h-3" />
      Demo mode — no real AI model was called
    </span>
  );
}

/** Badge for the existing deterministic summarizer used as a fallback.
 * Never labeled "AI-generated." */
export function DeterministicFallbackBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
      Deterministic summary (AI unavailable)
    </span>
  );
}

/** The two short, non-alarming privacy lines required near any AI Copilot
 * output. Kept deliberately small/muted per the "not visually overwhelming"
 * requirement. */
export function AiPrivacyFootnote() {
  return (
    <p className="text-xs text-slate-400 mt-2">
      Only information you are authorized to access is included. AI-generated content should be verified by a qualified healthcare professional.
    </p>
  );
}

/** Shown in place of AI output when the AI backend is unavailable or errors.
 * The surrounding deterministic feature must keep working regardless. */
export function AiUnavailableNotice({ reason }: { reason?: string }) {
  return (
    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2">
      <CloudOff className="w-4 h-4 text-slate-400 mt-0.5" />
      <div>
        <p className="text-sm text-slate-600 font-medium">AI assistance is unavailable right now.</p>
        <p className="text-xs text-slate-400 mt-0.5">
          {reason ?? 'This does not affect any existing CarePath functionality.'}
        </p>
      </div>
    </div>
  );
}

/** Shown when the AI backend returned an error rather than a clean result. */
export function AiErrorNotice({ reason }: { reason?: string }) {
  return (
    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2">
      <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5" />
      <div>
        <p className="text-sm text-amber-800 font-medium">AI request failed.</p>
        <p className="text-xs text-amber-700 mt-0.5">{reason ?? 'Please try again later.'}</p>
      </div>
    </div>
  );
}

/** Generic status badge for a feature whose exact wording differs from the
 * Copilot's (e.g. the Care Navigator's "AI-assisted interpretation —
 * verify the information below." / "Demo AI mode" / "Deterministic
 * interpretation — AI unavailable"), while keeping the same visual
 * language (color + icon per kind) as AiDisclaimerBadge/AiMockBadge/
 * DeterministicFallbackBadge above. */
export function AiStatusNote({ kind, text }: { kind: 'ai' | 'mock' | 'fallback'; text: string }) {
  const style = {
    ai: { classes: 'bg-teal-50 text-teal-700 border-teal-200', Icon: Sparkles },
    mock: { classes: 'bg-violet-50 text-violet-700 border-violet-200', Icon: FlaskConical },
    fallback: { classes: 'bg-slate-100 text-slate-600 border-slate-200', Icon: CloudOff },
  }[kind];
  const { Icon } = style;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border ${style.classes}`}>
      <Icon className="w-3 h-3" />
      {text}
    </span>
  );
}
