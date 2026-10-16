/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public Supabase project URL. Safe to expose in the frontend bundle —
   * used only to reach the ai-assistant Edge Function proxy, never an AI
   * provider secret. */
  readonly VITE_SUPABASE_URL?: string;
  /** Public Supabase anon key. Safe to expose in the frontend bundle. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
