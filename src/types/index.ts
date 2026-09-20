// CarePath Data Model — centralized types

export type Role = 'patient' | 'provider' | 'admin';

export type PatientPage =
  | 'home' | 'passport' | 'find-care' | 'navigation' | 'journey'
  | 'maternal' | 'referrals' | 'emergency' | 'settings';

export type ProviderPage =
  | 'overview' | 'patients' | 'referrals' | 'departments' | 'services'
  | 'map' | 'appointments' | 'flow' | 'health-info' | 'staff' | 'settings';

export type Severity = 'mild' | 'moderate' | 'severe';
export type MedicationStatus = 'active' | 'completed' | 'discontinued';
export type ReferralStatus = 'pending' | 'accepted' | 'completed';
export type ReferralPriority = 'routine' | 'urgent';
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type ServiceAvailability = 'available' | 'limited' | 'unavailable';
export type CareJourneyStatus = 'done' | 'current' | 'upcoming';

export type ServiceCategory =
  | 'general' | 'pediatrics' | 'maternal' | 'radiology' | 'laboratory'
  | 'pharmacy' | 'emergency' | 'cardiology' | 'diabetes' | 'dental' | 'mental' | 'ultrasound';

export interface Allergy {
  id: string;
  name: string;
  reaction: string;
  severity: Severity;
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  prescriber: string;
  status: MedicationStatus;
}

export interface MedicalHistoryItem {
  id: string;
  condition: string;
  date: string;
  notes: string;
}

export interface Visit {
  id: string;
  facilityId: string;
  facilityName: string;
  date: string;
  department: string;
  reason: string;
  summary: string;
}

export interface TestResult {
  id: string;
  test: string;
  date: string;
  result: string;
  provider: string;
}

export interface Referral {
  id: string;
  patientId: string;
  patientName: string;
  referringProvider: string;
  destinationFacilityId: string;
  destinationFacilityName: string;
  reason: string;
  requiredService: string;
  priority: ReferralPriority;
  notes: string;
  status: ReferralStatus;
  createdAt: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  facilityId: string;
  facilityName: string;
  department: string;
  provider: string;
  date: string;
  time: string;
  reason: string;
  status: AppointmentStatus;
}

export interface CareJourneyStep {
  id: string;
  label: string;
  status: CareJourneyStatus;
  date?: string;
  detail?: string;
}

export interface CareJourney {
  id: string;
  patientId: string;
  title: string;
  steps: CareJourneyStep[];
}

export interface FacilityLocation {
  id: string;
  name: string;
  building: string;
  floor: string;
  room: string;
  instructions: string;
}

export interface Department {
  id: string;
  name: string;
  building: string;
  floor: string;
  room: string;
  serviceIds: string[];
  availability: ServiceAvailability;
}

export interface ServiceItem {
  id: string;
  name: string;
  category: ServiceCategory;
  description: string;
  availability: ServiceAvailability;
}

export interface Facility {
  id: string;
  name: string;
  type: 'hospital' | 'clinic' | 'maternal-clinic' | 'laboratory';
  address: string;
  contact: string;
  hours: string;
  distanceKm: number;
  isDemo: boolean;
  serviceIds: string[];
  departments: Department[];
  locations: FacilityLocation[];
  navigationRoute: NavigationStep[];
}

export interface NavigationStep {
  id: string;
  label: string;
  detail: string;
}

export interface PatientProfile {
  id: string;
  name: string;
  dateOfBirth: string;
  gender: string;
  emergencyContact: { name: string; phone: string; relationship: string };
  bloodType: string;
  preferredEmergencyFacilityId: string;
}

export interface HealthPassport {
  patientId: string;
  allergies: Allergy[];
  medications: Medication[];
  medicalHistory: MedicalHistoryItem[];
  visits: Visit[];
  testResults: TestResult[];
  maternal?: MaternalInfo;
}

export interface MaternalInfo {
  pregnancyWeek: number;
  dueDate: string;
  gravida: number;
  para: number;
  bloodType: string;
  antenatalVisits: { id: string; date: string; facility: string; notes: string }[];
  notes: string;
}

export interface AccessPermission {
  id: string;
  patientId: string;
  facilityId: string;
  facilityName: string;
  sharedSections: string[];
  grantedAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  department: string;
  facilityId: string;
}

export interface CareIntent {
  intent: string;
  requiredService: string;
  serviceCategory: ServiceCategory;
  recommendedFacilityType: string[];
  urgency: 'routine' | 'urgent';
  isEmergency: boolean;
  warning?: string;
}

export interface CareRequest {
  id: string;
  patientId: string;
  rawInput: string;
  intent: CareIntent;
  selectedFacilityId?: string;
  createdAt: string;
}

export interface PatientFlowEntry {
  department: string;
  count: number;
}

export interface DashboardMetric {
  label: string;
  value: number;
  icon: string;
  trend?: string;
}

export interface ShareSelection {
  allergies: boolean;
  medications: boolean;
  medicalHistory: boolean;
  visits: boolean;
  maternal: boolean;
  testResults: boolean;
}

export interface AppState {
  role: Role | null;
  currentPatientId: string;
  currentFacilityId: string;
  patients: PatientProfile[];
  passports: Record<string, HealthPassport>;
  facilities: Facility[];
  services: ServiceItem[];
  referrals: Referral[];
  appointments: Appointment[];
  careJourneys: CareJourney[];
  accessPermissions: AccessPermission[];
  staff: StaffMember[];
  careRequests: CareRequest[];
  patientFlow: PatientFlowEntry[];
}
