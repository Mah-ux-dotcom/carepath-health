import type { CareIntent, Facility, ServiceCategory, ServiceItem } from '@/types';

interface IntentRule {
  keywords: string[];
  intent: string;
  requiredService: string;
  serviceCategory: ServiceCategory;
  recommendedFacilityType: string[];
  urgency: 'routine' | 'urgent';
}

const emergencyKeywords = [
  'emergency', 'severe pain', 'can\'t breathe', 'chest pain', 'unconscious',
  'bleeding heavily', 'stroke', 'severe bleeding', 'not breathing',
];

const concerningKeywords = [
  'severe', 'unbearable', 'fainting', 'dizzy', 'worsening', 'rapidly',
  'can\'t move', 'numbness', 'slurred', 'confusion',
];

const rules: IntentRule[] = [
  {
    keywords: ['ultrasound', 'sonogram', 'scan', 'imaging'],
    intent: 'Diagnostic imaging',
    requiredService: 'Ultrasound',
    serviceCategory: 'ultrasound',
    recommendedFacilityType: ['hospital', 'clinic'],
    urgency: 'routine',
  },
  {
    keywords: ['x-ray', 'xray', 'radiology', 'fracture', 'broken bone'],
    intent: 'Diagnostic imaging',
    requiredService: 'Radiology',
    serviceCategory: 'radiology',
    recommendedFacilityType: ['hospital'],
    urgency: 'routine',
  },
  {
    keywords: ['antenatal', 'prenatal', 'pregnant', 'pregnancy', 'maternity', 'maternal', 'obstetric'],
    intent: 'Maternal care',
    requiredService: 'Antenatal Care',
    serviceCategory: 'maternal',
    recommendedFacilityType: ['hospital', 'maternal-clinic'],
    urgency: 'routine',
  },
  {
    keywords: ['blood sugar', 'glucose', 'diabetes', 'hba1c', 'insulin'],
    intent: 'Diabetes / glucose testing',
    requiredService: 'Blood Glucose Test',
    serviceCategory: 'diabetes',
    recommendedFacilityType: ['clinic', 'hospital', 'laboratory'],
    urgency: 'routine',
  },
  {
    keywords: ['blood test', 'laboratory', 'lab test', 'blood work', 'urine test', 'stool test'],
    intent: 'Laboratory testing',
    requiredService: 'Laboratory Test',
    serviceCategory: 'laboratory',
    recommendedFacilityType: ['hospital', 'laboratory', 'clinic'],
    urgency: 'routine',
  },
  {
    keywords: ['blood pressure', 'hypertension', 'bp check'],
    intent: 'Blood pressure assessment',
    requiredService: 'Blood Pressure Check',
    serviceCategory: 'general',
    recommendedFacilityType: ['clinic', 'hospital'],
    urgency: 'routine',
  },
  {
    keywords: ['pediatrician', 'child', 'baby', 'infant', 'kid is sick', 'my child'],
    intent: 'Pediatric care',
    requiredService: 'Pediatrics Consultation',
    serviceCategory: 'pediatrics',
    recommendedFacilityType: ['hospital', 'clinic'],
    urgency: 'routine',
  },
  {
    keywords: ['heart', 'cardiac', 'cardiology', 'ecg', 'ekg', 'palpitation'],
    intent: 'Cardiac assessment',
    requiredService: 'Cardiology Consultation',
    serviceCategory: 'cardiology',
    recommendedFacilityType: ['hospital'],
    urgency: 'routine',
  },
  {
    keywords: ['general doctor', 'general physician', 'checkup', 'check-up', 'consultation', 'see a doctor', 'feeling unwell', 'sick'],
    intent: 'General medical consultation',
    requiredService: 'General Medicine Consultation',
    serviceCategory: 'general',
    recommendedFacilityType: ['clinic', 'hospital'],
    urgency: 'routine',
  },
  {
    keywords: ['pharmacy', 'prescription', 'medication refill', 'medicine', 'drugs'],
    intent: 'Pharmacy / prescription',
    requiredService: 'Pharmacy',
    serviceCategory: 'pharmacy',
    recommendedFacilityType: ['hospital', 'clinic'],
    urgency: 'routine',
  },
  {
    keywords: ['dental', 'tooth', 'teeth', 'dentist'],
    intent: 'Dental care',
    requiredService: 'Dental Consultation',
    serviceCategory: 'dental',
    recommendedFacilityType: ['clinic'],
    urgency: 'routine',
  },
  {
    keywords: ['mental health', 'counseling', 'therapist', 'depression', 'anxiety', 'psychiatrist'],
    intent: 'Mental health support',
    requiredService: 'Mental Health Consultation',
    serviceCategory: 'mental',
    recommendedFacilityType: ['clinic', 'hospital'],
    urgency: 'routine',
  },
];

const defaultIntent: IntentRule = {
  keywords: [],
  intent: 'General medical care',
  requiredService: 'General Medicine Consultation',
  serviceCategory: 'general',
  recommendedFacilityType: ['clinic', 'hospital'],
  urgency: 'routine',
};

export function interpretCareRequest(input: string): CareIntent {
  const lower = input.toLowerCase().trim();

  if (!lower) {
    return { ...defaultIntent, isEmergency: false, urgency: 'routine' };
  }

  const isEmergency = emergencyKeywords.some((k) => lower.includes(k));
  const hasConcerning = concerningKeywords.some((k) => lower.includes(k));

  let matched: IntentRule = defaultIntent;
  for (const rule of rules) {
    if (rule.keywords.some((k) => lower.includes(k))) {
      matched = rule;
      break;
    }
  }

  const urgency: 'routine' | 'urgent' = isEmergency ? 'urgent' : hasConcerning ? 'urgent' : matched.urgency;

  const warning = isEmergency
    ? 'This request describes a potentially urgent situation. Please seek emergency care immediately or contact your local emergency number.'
    : hasConcerning
    ? 'This information may require professional medical evaluation. Contact an appropriate healthcare professional or emergency service if symptoms worsen.'
    : undefined;

  return {
    intent: matched.intent,
    requiredService: matched.requiredService,
    serviceCategory: matched.serviceCategory,
    recommendedFacilityType: matched.recommendedFacilityType,
    urgency,
    isEmergency,
    warning,
  };
}

export function summarizePatientRecord(
  passport: {
    allergies: { name: string; reaction: string; severity: string }[];
    medications: { name: string; dosage: string; frequency: string; status: string }[];
    medicalHistory: { condition: string; date: string; notes: string }[];
    visits: { facilityName: string; date: string; department: string; reason: string; summary: string }[];
    testResults: { test: string; date: string; result: string }[];
  },
  sharedSections: string[],
  context?: { reason?: string },
): string {
  const lines: string[] = [];

  lines.push('PATIENT SUMMARY');
  lines.push('');

  if (context?.reason) {
    lines.push(`Reason for current visit: ${context.reason}`);
    lines.push('');
  }

  if (sharedSections.includes('allergies')) {
    if (passport.allergies.length) {
      lines.push('Known allergies:');
      passport.allergies.forEach((a) => lines.push(`  • ${a.name} — ${a.reaction} (${a.severity})`));
    } else {
      lines.push('Known allergies: None recorded');
    }
    lines.push('');
  }

  if (sharedSections.includes('medications')) {
    const active = passport.medications.filter((m) => m.status === 'active');
    if (active.length) {
      lines.push('Current medications:');
      active.forEach((m) => lines.push(`  • ${m.name} ${m.dosage}, ${m.frequency}`));
    } else {
      lines.push('Current medications: None active');
    }
    lines.push('');
  }

  if (sharedSections.includes('medicalHistory')) {
    if (passport.medications.length) {
      lines.push('Relevant medical history:');
      passport.medicalHistory.forEach((h) => lines.push(`  • ${h.condition} (${h.date}) — ${h.notes}`));
    } else {
      lines.push('Relevant medical history: None recorded');
    }
    lines.push('');
  }

  if (sharedSections.includes('visits') && passport.visits.length) {
    lines.push('Recent visits:');
    passport.visits.slice(0, 3).forEach((v) => lines.push(`  • ${v.date} — ${v.facilityName}, ${v.department}: ${v.reason}`));
    lines.push('');
  }

  if (sharedSections.includes('testResults') && passport.testResults.length) {
    lines.push('Recent test results:');
    passport.testResults.slice(0, 3).forEach((t) => lines.push(`  • ${t.test} (${t.date}): ${t.result}`));
    lines.push('');
  }

  lines.push('Note: This summary is generated from authorized patient-provided records. It does not constitute a diagnosis. Clinical evaluation by a qualified healthcare professional is required.');

  return lines.join('\n');
}

/**
 * Deterministic multi-service facility matching — a facility qualifies
 * only if it offers a service in EVERY requested category. This is the
 * sole authority for which facilities are shown for a (possibly
 * AI-interpreted) multi-service request; `categories` must already be
 * canonical ServiceCategory values (see src/lib/ai/careIntentSchema.ts) —
 * this function never sees or trusts raw AI/user text.
 *
 * With a single category this reduces to exactly the same eligibility
 * check the existing single-service Find Care flow already performs.
 */
export function matchFacilitiesForServiceCategories(
  facilities: Facility[],
  services: ServiceItem[],
  categories: ServiceCategory[],
): Facility[] {
  if (categories.length === 0) return facilities;
  return facilities.filter((facility) =>
    categories.every((category) => {
      const service = services.find((s) => s.category === category);
      return service ? facility.serviceIds.includes(service.id) : false;
    }),
  );
}
