// Presentational building blocks for AI-assisted surfaces.
//
// Not wired into any page yet — Phase 0 only adds the infrastructure.
// Future AI features (Phase 1+) should reuse these instead of inventing
// their own labeling, so "AI-generated — verify before acting." always
// reads identically across the app.

import { Sparkles, CloudOff, AlertTriangle } from 'lucide-react';
import { AI_DISCLAIMER } from '@/lib/ai/types';

/** Small badge to place next to any AI-generated content. */
export function AiDisclaimerBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200">
      <Sparkles className="w-3 h-3" />
      {AI_DISCLAIMER}
    </span>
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
