// CarePath AI infrastructure — authorized payload construction.
//
// Any provider-facing AI feature must build its request payload through
// this module rather than passing a passport/AppState slice around by hand.
// It re-applies the same `sharedSections` gate the UI already uses (see
// `permission.sharedSections.includes(...)` in ProviderViews.tsx) so an AI
// payload can never contain more than a human patient has explicitly
// authorized for that specific facility.

import type { AccessPermission, HealthPassport } from '@/types';

export type AuthorizedPassportPayload = Partial<
  Pick<HealthPassport, 'allergies' | 'medications' | 'medicalHistory' | 'visits' | 'testResults' | 'maternal'>
>;

/**
 * Builds the minimal, authorized-only slice of a patient's Health Passport
 * that a given facility's AI feature is allowed to see.
 *
 * - If `permission` is missing (no consent granted to this facility), the
 *   result is an empty object — never the raw passport.
 * - Only sections explicitly listed in `permission.sharedSections` are
 *   included, mirroring the provider UI's own gating exactly.
 */
export function buildAuthorizedPassportPayload(
  passport: HealthPassport,
  permission: AccessPermission | null | undefined,
): AuthorizedPassportPayload {
  if (!permission) return {};

  const sections = permission.sharedSections;
  const payload: AuthorizedPassportPayload = {};

  if (sections.includes('allergies')) payload.allergies = passport.allergies;
  if (sections.includes('medications')) payload.medications = passport.medications;
  if (sections.includes('medicalHistory')) payload.medicalHistory = passport.medicalHistory;
  if (sections.includes('visits')) payload.visits = passport.visits;
  if (sections.includes('testResults')) payload.testResults = passport.testResults;
  if (sections.includes('maternal') && passport.maternal) payload.maternal = passport.maternal;

  return payload;
}
