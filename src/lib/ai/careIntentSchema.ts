// Strict structured-output contract for the "care-intent-assist" AI
// feature (the patient-side Care Navigator).
//
// Two-stage validation, deliberately kept separate:
//  1. parseRawCareIntentResult — shape/type validation only. Rejects
//     (returns null) anything malformed: wrong types, missing fields,
//     disallowed enum values, oversized strings, HTML/script-like content,
//     too many array entries. This is the "do not trust the model's output
//     merely because it parses as JSON" gate.
//  2. normalizeCareIntentResult — deterministic canonicalization. Even a
//     well-typed response is not trusted to have used real service names:
//     every entry in `requestedServices` is checked against the app's own
//     canonical vocabulary (derived from the real service data, never
//     hardcoded twice) and only a confident match is treated as usable for
//     facility eligibility. Anything else is moved to `unresolvedServices`
//     for display only — it is never passed into deterministic matching.

import { services } from '@/data/mockData';
import type { ServiceCategory } from '@/types';

/**
 * The app's canonical service vocabulary — derived directly from the real
 * service definitions (src/data/mockData.ts), not a second hand-maintained
 * list. This is exactly what `Facility.serviceIds` / `ServiceItem.category`
 * already use everywhere else, so a canonical match here is guaranteed to
 * be meaningful to the deterministic facility matcher.
 */
export const CANONICAL_SERVICE_CATEGORIES: readonly ServiceCategory[] = Array.from(
  new Set(services.map((s) => s.category)),
);

export type CareIntentUrgency = 'routine' | 'soon' | 'urgent' | 'emergency' | 'unknown';
const URGENCY_VALUES: readonly CareIntentUrgency[] = ['routine', 'soon', 'urgent', 'emergency', 'unknown'];

export type CarePatientType = 'maternal' | 'child' | 'adult' | 'general';
const PATIENT_TYPE_VALUES: readonly CarePatientType[] = ['maternal', 'child', 'adult', 'general'];

const CONFIDENCE_VALUES = ['high', 'medium', 'low'] as const;
export type CareIntentConfidence = (typeof CONFIDENCE_VALUES)[number];

const MAX_SHORT_STRING = 120;
const MAX_LONG_STRING = 300;
const MAX_REQUESTED_SERVICES = 8;

// Defense in depth only — React already escapes every string we render, so
// this can't cause an XSS. It exists because the brief explicitly calls for
// rejecting "executable content", and a model response is still untrusted
// input worth bounding regardless of the rendering layer's own safety.
const EXECUTABLE_CONTENT_PATTERN = /<\s*script|javascript:|on\w+\s*=|<\s*[a-z][^>]*>/i;

function isSafeString(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength && !EXECUTABLE_CONTENT_PATTERN.test(value);
}

/** Shape exactly as the model was asked for it — `requestedServices` here
 * is still the model's own wording, not yet checked against the canonical
 * vocabulary. */
export interface RawCareIntentResult {
  careIntent: string;
  requestedServices: string[];
  patientType: string | null;
  urgency: CareIntentUrgency;
  clarificationNeeded: boolean;
  clarificationQuestion: string | null;
  confidence: CareIntentConfidence;
}

/**
 * Strict shape/type validation. Returns null for anything malformed.
 * Unknown/extra keys on the input (e.g. a model-invented `facilityName`,
 * `route`, or `availability`) are never read — this function only ever
 * extracts the fields listed below, so such fields can't reach the UI or
 * facility matching no matter what the model includes.
 */
export function parseRawCareIntentResult(value: unknown): RawCareIntentResult | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;

  if (!isSafeString(obj.careIntent, MAX_SHORT_STRING)) return null;

  if (!Array.isArray(obj.requestedServices) || obj.requestedServices.length > MAX_REQUESTED_SERVICES) return null;
  if (!obj.requestedServices.every((s) => isSafeString(s, 60))) return null;

  if (obj.patientType !== null && !isSafeString(obj.patientType, 40)) return null;

  if (typeof obj.urgency !== 'string' || !URGENCY_VALUES.includes(obj.urgency as CareIntentUrgency)) return null;

  if (typeof obj.clarificationNeeded !== 'boolean') return null;

  if (obj.clarificationQuestion !== null && !isSafeString(obj.clarificationQuestion, MAX_LONG_STRING)) return null;

  if (typeof obj.confidence !== 'string' || !CONFIDENCE_VALUES.includes(obj.confidence as CareIntentConfidence)) return null;

  return {
    careIntent: obj.careIntent,
    requestedServices: obj.requestedServices as string[],
    patientType: obj.patientType as string | null,
    urgency: obj.urgency as CareIntentUrgency,
    clarificationNeeded: obj.clarificationNeeded,
    clarificationQuestion: obj.clarificationQuestion as string | null,
    confidence: obj.confidence as CareIntentConfidence,
  };
}

/** Final, normalized shape the rest of the app is allowed to use.
 * `requestedServices` here is guaranteed to be a subset of
 * CANONICAL_SERVICE_CATEGORIES — safe to feed into deterministic facility
 * matching. Everything the model mentioned that couldn't be confidently
 * mapped lives in `unresolvedServices` instead, for display only. */
export interface CareIntentResult {
  careIntent: string;
  requestedServices: ServiceCategory[];
  unresolvedServices: string[];
  patientType: CarePatientType | null;
  urgency: CareIntentUrgency;
  clarificationNeeded: boolean;
  clarificationQuestion: string | null;
  confidence: CareIntentConfidence;
}

/** Common synonyms/phrasing mapped to this app's real canonical service
 * categories. Deliberately conservative — ambiguous words like "scan" are
 * NOT included here; disambiguating those is the AI's job (via
 * clarificationNeeded), not this normalizer's job to guess. */
const SERVICE_SYNONYMS: Record<string, ServiceCategory> = {
  'antenatal care': 'maternal',
  antenatal: 'maternal',
  prenatal: 'maternal',
  'prenatal care': 'maternal',
  pregnancy: 'maternal',
  'pregnancy checkup': 'maternal',
  maternity: 'maternal',
  obstetric: 'maternal',
  'general medicine': 'general',
  'general practice': 'general',
  'general physician': 'general',
  gp: 'general',
  checkup: 'general',
  pediatric: 'pediatrics',
  paediatric: 'pediatrics',
  paediatrics: 'pediatrics',
  'child doctor': 'pediatrics',
  'kids doctor': 'pediatrics',
  'x ray': 'radiology',
  xray: 'radiology',
  lab: 'laboratory',
  'lab test': 'laboratory',
  'blood work': 'laboratory',
  'blood test': 'laboratory',
  chemist: 'pharmacy',
  drugstore: 'pharmacy',
  prescription: 'pharmacy',
  heart: 'cardiology',
  cardiac: 'cardiology',
  'blood sugar': 'diabetes',
  glucose: 'diabetes',
  tooth: 'dental',
  teeth: 'dental',
  dentist: 'dental',
  counseling: 'mental',
  therapy: 'mental',
  psychiatry: 'mental',
  sonogram: 'ultrasound',
};

function normalizeKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
}

/** Exported so other AI features (e.g. the referral drafting assistant)
 * can canonicalize a single service string the same way, without copying
 * the synonym table — a second copy would itself become a competing
 * source of truth. */
export function canonicalizeServiceCategory(raw: string): ServiceCategory | null {
  const key = normalizeKey(raw);
  if ((CANONICAL_SERVICE_CATEGORIES as readonly string[]).includes(key)) return key as ServiceCategory;
  return SERVICE_SYNONYMS[key] ?? null;
}

/** Deterministic normalization step — never assumes the model's strings
 * are canonical just because they type-checked. */
export function normalizeCareIntentResult(raw: RawCareIntentResult): CareIntentResult {
  const requestedServices: ServiceCategory[] = [];
  const unresolvedServices: string[] = [];

  for (const entry of raw.requestedServices) {
    const canonical = canonicalizeServiceCategory(entry);
    if (canonical) {
      if (!requestedServices.includes(canonical)) requestedServices.push(canonical);
    } else {
      unresolvedServices.push(entry);
    }
  }

  const patientType = PATIENT_TYPE_VALUES.includes(raw.patientType as CarePatientType)
    ? (raw.patientType as CarePatientType)
    : null;

  return {
    careIntent: raw.careIntent,
    requestedServices,
    unresolvedServices,
    patientType,
    urgency: raw.urgency,
    clarificationNeeded: raw.clarificationNeeded,
    clarificationQuestion: raw.clarificationQuestion,
    confidence: raw.confidence,
  };
}

/** Convenience: strict parse + normalize in one call. Returns null only
 * when the shape itself is untrustworthy — a validly-shaped response that
 * merely used unrecognized service wording still returns a result, with
 * those entries moved to `unresolvedServices`. */
export function parseCareIntentResult(value: unknown): CareIntentResult | null {
  const raw = parseRawCareIntentResult(value);
  if (!raw) return null;
  return normalizeCareIntentResult(raw);
}
