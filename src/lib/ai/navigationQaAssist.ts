// Grounded Hospital Navigation Q&A orchestration.
//
// The AI's only job is to identify WHICH canonical destination (a
// department, a facility-offered service, a curated location, or a room
// number) the patient's question is about. This module is the sole
// authority on WHERE that destination actually is and what the route to
// it looks like — every route step is constructed here from
// facility.departments / facility.locations / facility.navigationRoute,
// never from the AI response. If the AI's destinationId doesn't resolve
// against the current facility's real data, it is rejected exactly like
// an unavailable AI response — never displayed.

import type { Department, Facility, FacilityLocation, ServiceCategory, ServiceItem } from '@/types';
import { callAiAssistant } from './client';
import type { CareIntentConfidence } from './careIntentSchema';
import {
  parseNavigationAnswerResult,
  type NavDestinationType,
  canonicalizeNavigationServiceId,
} from './navigationQaSchema';

export type NavigationQaKind = 'ai' | 'mock' | 'fallback';

export interface NavigationAnswer {
  /** Supplementary, AI-authored (or empty in fallback) text. Never the
   * source of the displayed route. */
  answer: string;
  destinationType: NavDestinationType;
  destinationLabel: string | null;
  building: string | null;
  floor: string | null;
  room: string | null;
  /** Always constructed by this module from canonical data — see
   * buildRouteSteps. Empty when nothing could be resolved. */
  routeSteps: string[];
  /** True when the facility's one curated navigationRoute was used
   * verbatim because it already ends at this destination. */
  usedCuratedRoute: boolean;
  clarificationNeeded: boolean;
  clarificationQuestion: string | null;
  confidence: CareIntentConfidence;
}

export type NavigationQaOutcome =
  | { kind: 'ai'; result: NavigationAnswer; disclaimer: string }
  | { kind: 'mock'; result: NavigationAnswer; notice: string }
  | { kind: 'fallback'; result: NavigationAnswer; reason: string };

const REQUEST_TIMEOUT_MS = 12000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('AI request timed out.')), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (err) => { clearTimeout(timer); reject(err); },
    );
  });
}

const UNRESOLVED_ANSWER: NavigationAnswer = {
  answer: '',
  destinationType: 'unknown',
  destinationLabel: null,
  building: null,
  floor: null,
  room: null,
  routeSteps: [],
  usedCuratedRoute: false,
  clarificationNeeded: true,
  clarificationQuestion: 'What service, department, or room are you looking for?',
  confidence: 'low',
};

/** Minimal, non-PHI grounding context — the facility's own navigable
 * structure only. No patient data of any kind. */
export interface NavigationGroundingContext {
  facilityName: string;
  services: string[]; // canonical categories that resolve to a real department
  departments: { id: string; name: string; building: string; floor: string; room: string }[];
  locations: { id: string; name: string; building: string; floor: string; room: string; instructions: string }[];
  routeEndsAt: string | null; // the facility's one curated route's final step label
}

export function buildNavigationGroundingContext(facility: Facility, services: ServiceItem[]): NavigationGroundingContext {
  const navigableCategories = new Set(
    facility.departments.flatMap((d) => d.serviceIds).map((sid) => services.find((s) => s.id === sid)?.category).filter((c): c is ServiceCategory => !!c),
  );
  return {
    facilityName: facility.name,
    services: Array.from(navigableCategories),
    departments: facility.departments.map((d) => ({ id: d.id, name: d.name, building: d.building, floor: d.floor, room: d.room })),
    locations: facility.locations.map((l) => ({ id: l.id, name: l.name, building: l.building, floor: l.floor, room: l.room, instructions: l.instructions })),
    routeEndsAt: facility.navigationRoute.length > 0 ? facility.navigationRoute[facility.navigationRoute.length - 1].label : null,
  };
}

interface ResolvedDestination {
  label: string;
  building: string;
  floor: string;
  room: string;
  matchedLocation: FacilityLocation | null;
}

function resolveDepartment(d: Department, facility: Facility): ResolvedDestination {
  const matchedLocation = facility.locations.find((l) => l.name.toLowerCase() === d.name.toLowerCase()) ?? null;
  return { label: d.name, building: d.building, floor: d.floor, room: d.room, matchedLocation };
}

function resolveLocation(l: FacilityLocation): ResolvedDestination {
  return { label: l.name, building: l.building, floor: l.floor, room: l.room, matchedLocation: l };
}

/**
 * The canonical-data authority. Never trusts destinationType/destinationId
 * from the AI as real — always re-derives against the live
 * facility/services arrays. Returns null when nothing verifiable exists,
 * which callers must treat exactly like "unknown".
 */
export function resolveDestination(
  facility: Facility,
  services: ServiceItem[],
  destinationType: NavDestinationType,
  destinationId: string | null,
): ResolvedDestination | null {
  if (destinationType === 'unknown' || !destinationId) return null;

  if (destinationType === 'department') {
    const dept = facility.departments.find((d) => d.id === destinationId);
    return dept ? resolveDepartment(dept, facility) : null;
  }

  if (destinationType === 'location') {
    const loc = facility.locations.find((l) => l.id === destinationId);
    return loc ? resolveLocation(loc) : null;
  }

  if (destinationType === 'room') {
    const room = destinationId.trim().toLowerCase();
    const dept = facility.departments.find((d) => d.room.trim().toLowerCase() === room);
    if (dept) return resolveDepartment(dept, facility);
    const loc = facility.locations.find((l) => l.room.trim().toLowerCase() === room);
    return loc ? resolveLocation(loc) : null;
  }

  if (destinationType === 'service') {
    const category = canonicalizeNavigationServiceId(destinationId);
    if (!category) return null;
    const service = services.find((s) => s.category === category && facility.serviceIds.includes(s.id));
    if (!service) return null;
    const dept = facility.departments.find((d) => d.serviceIds.includes(service.id));
    return dept ? resolveDepartment(dept, facility) : null;
  }

  return null;
}

/**
 * Constructs the route to display — always from canonical data, never
 * from the AI. Prefers the facility's one curated navigationRoute
 * verbatim when it already ends at this destination (by label match);
 * otherwise builds a route from the canonical entrance/registration
 * locations plus the resolved destination's own recorded instructions —
 * every piece a real field on facility.locations/departments, nothing
 * invented.
 */
export function buildRouteSteps(facility: Facility, resolved: ResolvedDestination): { steps: string[]; usedCuratedRoute: boolean } {
  const lastStep = facility.navigationRoute[facility.navigationRoute.length - 1];
  const label = resolved.label.toLowerCase();
  const matchesCuratedTarget = !!lastStep && (lastStep.label.toLowerCase().includes(label) || label.includes(lastStep.label.toLowerCase()));

  if (matchesCuratedTarget) {
    return { steps: facility.navigationRoute.map((s) => `${s.label} — ${s.detail}`), usedCuratedRoute: true };
  }

  const entrance = facility.locations.find((l) => l.name.toLowerCase().includes('entrance'));
  const registration = facility.locations.find((l) => /registration|reception/i.test(l.name));
  const steps: string[] = [];
  const seenIds = new Set<string>();

  if (entrance) { steps.push(`${entrance.name} — ${entrance.instructions}`); seenIds.add(entrance.id); }
  if (registration && !seenIds.has(registration.id)) { steps.push(`${registration.name} — ${registration.instructions}`); seenIds.add(registration.id); }
  if (resolved.matchedLocation && !seenIds.has(resolved.matchedLocation.id)) {
    steps.push(`${resolved.matchedLocation.name} — ${resolved.matchedLocation.instructions}`);
  }
  steps.push(`Arrive at ${resolved.label} — ${resolved.building}, Floor ${resolved.floor}, Room ${resolved.room}`);

  return { steps, usedCuratedRoute: false };
}

function answerFromResolved(rawAnswer: string, destinationType: NavDestinationType, resolved: ResolvedDestination, facility: Facility, confidence: CareIntentConfidence): NavigationAnswer {
  const { steps, usedCuratedRoute } = buildRouteSteps(facility, resolved);
  return {
    answer: rawAnswer,
    destinationType,
    destinationLabel: resolved.label,
    building: resolved.building,
    floor: resolved.floor,
    room: resolved.room,
    routeSteps: steps,
    usedCuratedRoute,
    clarificationNeeded: false,
    clarificationQuestion: null,
    confidence,
  };
}

/** Deterministic, no-AI matcher — used both as the fallback path and as
 * what the fallback path always is regardless of why AI wasn't used.
 * Scans the question for this facility's own department/location names
 * and room numbers, and its navigable service categories. */
function deterministicMatch(question: string, facility: Facility, services: ServiceItem[]): { type: NavDestinationType; id: string | null } {
  const q = question.toLowerCase();

  const roomToken = q.match(/\b\d+\b/)?.[0];
  if (roomToken) {
    const deptByRoom = facility.departments.find((d) => d.room.trim().toLowerCase() === roomToken);
    const locByRoom = facility.locations.find((l) => l.room.trim().toLowerCase() === roomToken);
    if (deptByRoom || locByRoom) return { type: 'room', id: roomToken };
  }

  const dept = facility.departments.find((d) => q.includes(d.name.toLowerCase()));
  if (dept) return { type: 'department', id: dept.id };

  const loc = facility.locations.find((l) => q.includes(l.name.toLowerCase()));
  if (loc) return { type: 'location', id: loc.id };

  const context = buildNavigationGroundingContext(facility, services);
  const category = context.services.find((c) => q.includes(c));
  if (category) return { type: 'service', id: category };

  return { type: 'unknown', id: null };
}

function runFallback(question: string, facility: Facility, services: ServiceItem[], reason: string): NavigationQaOutcome {
  if (!question.trim()) {
    return { kind: 'fallback', result: UNRESOLVED_ANSWER, reason };
  }

  const match = deterministicMatch(question, facility, services);
  if (match.type === 'unknown') {
    return { kind: 'fallback', result: UNRESOLVED_ANSWER, reason };
  }

  const resolved = resolveDestination(facility, services, match.type, match.id);
  if (!resolved) {
    return { kind: 'fallback', result: UNRESOLVED_ANSWER, reason };
  }

  return { kind: 'fallback', result: answerFromResolved('', match.type, resolved, facility, 'medium'), reason };
}

/**
 * Answers a navigation question about the currently selected facility.
 * Sends only the question and this facility's own navigable structure —
 * no patient data of any kind ever leaves the browser for this feature.
 */
export async function askNavigationQuestion(params: {
  question: string;
  facility: Facility;
  services: ServiceItem[];
}): Promise<NavigationQaOutcome> {
  const { question, facility, services } = params;

  if (!question.trim()) return runFallback(question, facility, services, 'No question was entered.');

  const groundingContext = buildNavigationGroundingContext(facility, services);

  let aiResult;
  try {
    aiResult = await withTimeout(
      callAiAssistant({ feature: 'navigation-qa', payload: { question, facility: groundingContext } }),
      REQUEST_TIMEOUT_MS,
    );
  } catch (err) {
    return runFallback(question, facility, services, err instanceof Error ? err.message : 'AI request failed.');
  }

  if (aiResult.status === 'unavailable' || aiResult.status === 'error') {
    return runFallback(question, facility, services, aiResult.reason);
  }

  const parsed = parseNavigationAnswerResult(aiResult.data);
  if (!parsed) {
    return runFallback(question, facility, services, 'AI response did not match the expected structured format.');
  }

  const buildOutcome = (result: NavigationAnswer): NavigationQaOutcome => {
    if (aiResult.provider === 'mock') return { kind: 'mock', result, notice: 'Demo AI mode — no real AI model was called.' };
    return { kind: 'ai', result, disclaimer: 'AI-assisted navigation — verify against facility signage.' };
  };

  if (parsed.clarificationNeeded || parsed.destinationType === 'unknown') {
    return buildOutcome({
      ...UNRESOLVED_ANSWER,
      answer: parsed.answer,
      clarificationQuestion: parsed.clarificationQuestion ?? UNRESOLVED_ANSWER.clarificationQuestion,
      confidence: parsed.confidence,
    });
  }

  const resolved = resolveDestination(facility, services, parsed.destinationType, parsed.destinationId);
  if (!resolved) {
    // Canonical data rejects the AI's suggestion outright — it does not
    // exist in this facility's real records, so it is never displayed.
    return buildOutcome({
      ...UNRESOLVED_ANSWER,
      answer: parsed.answer,
      clarificationQuestion: "I couldn't confirm that location in this facility's records. Could you rephrase, or ask about a specific department or service?",
    });
  }

  return buildOutcome(answerFromResolved(parsed.answer, parsed.destinationType, resolved, facility, parsed.confidence));
}
