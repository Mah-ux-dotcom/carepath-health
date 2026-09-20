import type {
  AppState, Facility, ServiceItem, PatientProfile, HealthPassport,
  Referral, Appointment, CareJourney, AccessPermission, StaffMember,
  CareRequest, PatientFlowEntry,
} from '@/types';

export const services: ServiceItem[] = [
  { id: 'svc-general', name: 'General Medicine', category: 'general', description: 'Primary care consultations and routine checkups', availability: 'available' },
  { id: 'svc-pediatrics', name: 'Pediatrics', category: 'pediatrics', description: 'Medical care for infants and children', availability: 'available' },
  { id: 'svc-maternal', name: 'Maternal Care', category: 'maternal', description: 'Antenatal, delivery and postnatal services', availability: 'available' },
  { id: 'svc-ultrasound', name: 'Ultrasound', category: 'ultrasound', description: 'Diagnostic ultrasound imaging', availability: 'available' },
  { id: 'svc-radiology', name: 'Radiology', category: 'radiology', description: 'X-ray and diagnostic imaging', availability: 'available' },
  { id: 'svc-laboratory', name: 'Laboratory', category: 'laboratory', description: 'Blood tests and diagnostic lab work', availability: 'available' },
  { id: 'svc-pharmacy', name: 'Pharmacy', category: 'pharmacy', description: 'Prescription dispensing', availability: 'available' },
  { id: 'svc-emergency', name: 'Emergency Care', category: 'emergency', description: '24/7 emergency department', availability: 'available' },
  { id: 'svc-cardiology', name: 'Cardiology', category: 'cardiology', description: 'Heart and cardiovascular care', availability: 'available' },
  { id: 'svc-diabetes', name: 'Diabetes Care', category: 'diabetes', description: 'Blood glucose testing and diabetes management', availability: 'available' },
  { id: 'svc-dental', name: 'Dental', category: 'dental', description: 'Dental and oral health', availability: 'available' },
  { id: 'svc-mental', name: 'Mental Health', category: 'mental', description: 'Counseling and psychiatric services', availability: 'available' },
];

export const facilities: Facility[] = [
  {
    id: 'fac-stmary',
    name: "St. Mary's General Hospital",
    type: 'hospital',
    address: '12 Riverside Avenue, North District',
    contact: '+1 555 0100',
    hours: '24 hours',
    distanceKm: 2.1,
    isDemo: true,
    serviceIds: ['svc-general', 'svc-pediatrics', 'svc-maternal', 'svc-ultrasound', 'svc-radiology', 'svc-laboratory', 'svc-pharmacy', 'svc-emergency', 'svc-cardiology'],
    departments: [
      { id: 'dep-stmary-reg', name: 'Registration', building: 'Main', floor: 'Ground', room: '101', serviceIds: [], availability: 'available' },
      { id: 'dep-stmary-gen', name: 'General Medicine', building: 'Building A', floor: '1st', room: '150', serviceIds: ['svc-general'], availability: 'available' },
      { id: 'dep-stmary-rad', name: 'Radiology', building: 'Building C', floor: '2nd', room: '208', serviceIds: ['svc-ultrasound', 'svc-radiology'], availability: 'available' },
      { id: 'dep-stmary-mat', name: 'Maternal Care', building: 'Building B', floor: '3rd', room: '310', serviceIds: ['svc-maternal'], availability: 'available' },
      { id: 'dep-stmary-lab', name: 'Laboratory', building: 'Building A', floor: '2nd', room: '220', serviceIds: ['svc-laboratory'], availability: 'available' },
      { id: 'dep-stmary-pharm', name: 'Pharmacy', building: 'Main', floor: 'Ground', room: '110', serviceIds: ['svc-pharmacy'], availability: 'available' },
      { id: 'dep-stmary-er', name: 'Emergency', building: 'Main', floor: 'Ground', room: '001', serviceIds: ['svc-emergency'], availability: 'available' },
    ],
    locations: [
      { id: 'loc-stmary-entrance', name: 'Main Entrance', building: 'Main', floor: 'Ground', room: '—', instructions: 'Enter through the main glass doors' },
      { id: 'loc-stmary-reg', name: 'Registration Desk', building: 'Main', floor: 'Ground', room: '101', instructions: 'Straight ahead from the entrance' },
      { id: 'loc-stmary-rad', name: 'Radiology', building: 'Building C', floor: '2nd', room: '208', instructions: 'Take the corridor right, then elevators to 2nd floor' },
      { id: 'loc-stmary-mat', name: 'Maternal Care', building: 'Building B', floor: '3rd', room: '310', instructions: 'Cross the atrium, Building B elevators to 3rd floor' },
    ],
    navigationRoute: [
      { id: 'n1', label: 'Main Entrance', detail: 'Enter through main doors' },
      { id: 'n2', label: 'Registration Desk', detail: 'Ground floor, Room 101 — check in here' },
      { id: 'n3', label: 'Building C', detail: 'Take the right corridor past the atrium' },
      { id: 'n4', label: '2nd Floor', detail: 'Elevator or stairs to the second floor' },
      { id: 'n5', label: 'Radiology Department', detail: 'Room 208 — your destination' },
    ],
  },
  {
    id: 'fac-citycare',
    name: 'CityCare Medical Center',
    type: 'hospital',
    address: '45 Central Boulevard, Downtown',
    contact: '+1 555 0200',
    hours: '24 hours',
    distanceKm: 4.3,
    isDemo: true,
    serviceIds: ['svc-general', 'svc-ultrasound', 'svc-laboratory', 'svc-pediatrics', 'svc-pharmacy', 'svc-cardiology', 'svc-diabetes'],
    departments: [
      { id: 'dep-city-reg', name: 'Registration', building: 'Main', floor: 'Ground', room: 'G05', serviceIds: [], availability: 'available' },
      { id: 'dep-city-gen', name: 'General Medicine', building: 'Tower 1', floor: '2nd', room: '205', serviceIds: ['svc-general', 'svc-diabetes'], availability: 'available' },
      { id: 'dep-city-rad', name: 'Radiology', building: 'Tower 2', floor: '1st', room: '120', serviceIds: ['svc-ultrasound'], availability: 'available' },
      { id: 'dep-city-lab', name: 'Laboratory', building: 'Tower 1', floor: '1st', room: '110', serviceIds: ['svc-laboratory'], availability: 'available' },
      { id: 'dep-city-ped', name: 'Pediatrics', building: 'Tower 2', floor: '3rd', room: '305', serviceIds: ['svc-pediatrics'], availability: 'available' },
      { id: 'dep-city-pharm', name: 'Pharmacy', building: 'Main', floor: 'Ground', room: 'G10', serviceIds: ['svc-pharmacy'], availability: 'available' },
    ],
    locations: [
      { id: 'loc-city-entrance', name: 'Main Entrance', building: 'Main', floor: 'Ground', room: '—', instructions: 'Main lobby entrance' },
      { id: 'loc-city-reg', name: 'Registration Desk', building: 'Main', floor: 'Ground', room: 'G05', instructions: 'Left of the lobby' },
      { id: 'loc-city-rad', name: 'Radiology', building: 'Tower 2', floor: '1st', room: '120', instructions: 'Cross to Tower 2, first door on the right' },
    ],
    navigationRoute: [
      { id: 'n1', label: 'Main Entrance', detail: 'Enter the main lobby' },
      { id: 'n2', label: 'Registration Desk', detail: 'Ground floor, Room G05' },
      { id: 'n3', label: 'Tower 2', detail: 'Cross the connecting corridor to Tower 2' },
      { id: 'n4', label: 'Radiology', detail: '1st floor, Room 120' },
    ],
  },
  {
    id: 'fac-sunrise',
    name: 'Sunrise Community Clinic',
    type: 'clinic',
    address: '8 Park Lane, East District',
    contact: '+1 555 0300',
    hours: '8:00 AM – 6:00 PM',
    distanceKm: 1.8,
    isDemo: true,
    serviceIds: ['svc-general', 'svc-maternal', 'svc-pediatrics', 'svc-laboratory', 'svc-dental', 'svc-mental'],
    departments: [
      { id: 'dep-sun-reg', name: 'Reception', building: 'Main', floor: 'Ground', room: '—', serviceIds: [], availability: 'available' },
      { id: 'dep-sun-gen', name: 'General Medicine', building: 'Main', floor: '1st', room: '4', serviceIds: ['svc-general'], availability: 'available' },
      { id: 'dep-sun-mat', name: 'Maternal Care', building: 'Main', floor: '1st', room: '6', serviceIds: ['svc-maternal'], availability: 'available' },
      { id: 'dep-sun-lab', name: 'Laboratory', building: 'Annex', floor: 'Ground', room: '2', serviceIds: ['svc-laboratory'], availability: 'available' },
    ],
    locations: [
      { id: 'loc-sun-entrance', name: 'Main Entrance', building: 'Main', floor: 'Ground', room: '—', instructions: 'Street-level entrance' },
      { id: 'loc-sun-reception', name: 'Reception', building: 'Main', floor: 'Ground', room: '—', instructions: 'Straight ahead' },
      { id: 'loc-sun-mat', name: 'Maternal Care', building: 'Main', floor: '1st', room: '6', instructions: 'Stairs to first floor, first door on the left' },
    ],
    navigationRoute: [
      { id: 'n1', label: 'Main Entrance', detail: 'Street-level entrance' },
      { id: 'n2', label: 'Reception', detail: 'Check in at reception' },
      { id: 'n3', label: 'Maternal Care', detail: '1st floor, Room 6' },
    ],
  },
];

export const patients: PatientProfile[] = [
  {
    id: 'pat-1',
    name: 'Amara Okafor',
    dateOfBirth: '1992-03-15',
    gender: 'Female',
    emergencyContact: { name: 'Daniel Okafor', phone: '+1 555 0444', relationship: 'Spouse' },
    bloodType: 'O+',
    preferredEmergencyFacilityId: 'fac-stmary',
  },
  {
    id: 'pat-2',
    name: 'Liam Bennett',
    dateOfBirth: '1985-07-22',
    gender: 'Male',
    emergencyContact: { name: 'Sarah Bennett', phone: '+1 555 0555', relationship: 'Spouse' },
    bloodType: 'A+',
    preferredEmergencyFacilityId: 'fac-citycare',
  },
  {
    id: 'pat-3',
    name: 'Priya Sharma',
    dateOfBirth: '1995-11-30',
    gender: 'Female',
    emergencyContact: { name: 'Anil Sharma', phone: '+1 555 0666', relationship: 'Brother' },
    bloodType: 'B+',
    preferredEmergencyFacilityId: 'fac-stmary',
  },
];

export const passports: Record<string, HealthPassport> = {
  'pat-1': {
    patientId: 'pat-1',
    allergies: [
      { id: 'a1', name: 'Penicillin', reaction: 'Skin rash', severity: 'moderate' },
      { id: 'a2', name: 'Latex', reaction: 'Contact dermatitis', severity: 'mild' },
    ],
    medications: [
      { id: 'm1', name: 'Prenatal Vitamins', dosage: '1 tablet', frequency: 'Daily', prescriber: 'Dr. F. Mensah', status: 'active' },
      { id: 'm2', name: 'Folic Acid', dosage: '400mcg', frequency: 'Daily', prescriber: 'Dr. F. Mensah', status: 'active' },
    ],
    medicalHistory: [
      { id: 'h1', condition: 'Asthma (mild, childhood)', date: '1998', notes: 'Resolved in adulthood' },
    ],
    visits: [
      { id: 'v1', facilityId: 'fac-stmary', facilityName: "St. Mary's General Hospital", date: '2026-08-12', department: 'Maternal Care', reason: 'Antenatal visit — 16 weeks', summary: 'Routine antenatal checkup. Blood pressure normal. Ultrasound scheduled.' },
      { id: 'v2', facilityId: 'fac-sunrise', facilityName: 'Sunrise Community Clinic', date: '2026-07-01', department: 'General Medicine', reason: 'Initial pregnancy confirmation', summary: 'Pregnancy confirmed. Referred to maternal care.' },
    ],
    testResults: [
      { id: 't1', test: 'Full Blood Count', date: '2026-08-12', result: 'Within normal range', provider: "St. Mary's General Hospital" },
      { id: 't2', test: 'Blood Type', date: '2026-07-01', result: 'O+', provider: 'Sunrise Community Clinic' },
    ],
    maternal: {
      pregnancyWeek: 24,
      dueDate: '2026-12-20',
      gravida: 1,
      para: 0,
      bloodType: 'O+',
      antenatalVisits: [
        { id: 'av1', date: '2026-07-01', facility: 'Sunrise Community Clinic', notes: 'Pregnancy confirmation' },
        { id: 'av2', date: '2026-08-12', facility: "St. Mary's General Hospital", notes: '16-week antenatal check' },
      ],
      notes: 'Routine low-risk pregnancy. Next ultrasound at 24 weeks.',
    },
  },
  'pat-2': {
    patientId: 'pat-2',
    allergies: [
      { id: 'a3', name: 'Aspirin', reaction: 'Hives', severity: 'moderate' },
    ],
    medications: [
      { id: 'm3', name: 'Lisinopril', dosage: '10mg', frequency: 'Daily', prescriber: 'Dr. R. Cole', status: 'active' },
      { id: 'm4', name: 'Metformin', dosage: '500mg', frequency: 'Twice daily', prescriber: 'Dr. R. Cole', status: 'active' },
    ],
    medicalHistory: [
      { id: 'h2', condition: 'Hypertension', date: '2020', notes: 'Managed with medication' },
      { id: 'h3', condition: 'Type 2 Diabetes', date: '2021', notes: 'Diet and metformin controlled' },
    ],
    visits: [
      { id: 'v3', facilityId: 'fac-citycare', facilityName: 'CityCare Medical Center', date: '2026-09-02', department: 'General Medicine', reason: 'Diabetes follow-up', summary: 'HbA1c improved. Continue current management.' },
    ],
    testResults: [
      { id: 't3', test: 'HbA1c', date: '2026-09-02', result: '6.8%', provider: 'CityCare Medical Center' },
      { id: 't4', test: 'Blood Pressure', date: '2026-09-02', result: '128/82', provider: 'CityCare Medical Center' },
    ],
  },
  'pat-3': {
    patientId: 'pat-3',
    allergies: [],
    medications: [
      { id: 'm5', name: 'Levothyroxine', dosage: '50mcg', frequency: 'Daily', prescriber: 'Dr. A. Lee', status: 'active' },
    ],
    medicalHistory: [
      { id: 'h4', condition: 'Hypothyroidism', date: '2023', notes: 'Well controlled on replacement therapy' },
    ],
    visits: [
      { id: 'v4', facilityId: 'fac-sunrise', facilityName: 'Sunrise Community Clinic', date: '2026-06-15', department: 'General Medicine', reason: 'Annual checkup', summary: 'Thyroid levels normal. Continue medication.' },
    ],
    testResults: [
      { id: 't5', test: 'TSH', date: '2026-06-15', result: '2.1 mIU/L (normal)', provider: 'Sunrise Community Clinic' },
    ],
  },
};

export const referrals: Referral[] = [
  {
    id: 'ref-1',
    patientId: 'pat-1',
    patientName: 'Amara Okafor',
    referringProvider: 'Dr. F. Mensah',
    destinationFacilityId: 'fac-stmary',
    destinationFacilityName: "St. Mary's General Hospital",
    reason: '24-week anatomy ultrasound',
    requiredService: 'Ultrasound',
    priority: 'routine',
    notes: 'Routine anatomy scan. Patient is 24 weeks pregnant.',
    status: 'pending',
    createdAt: '2026-09-15',
  },
  {
    id: 'ref-2',
    patientId: 'pat-2',
    patientName: 'Liam Bennett',
    referringProvider: 'Dr. R. Cole',
    destinationFacilityId: 'fac-citycare',
    destinationFacilityName: 'CityCare Medical Center',
    reason: 'Cardiac assessment',
    requiredService: 'Cardiology',
    priority: 'urgent',
    notes: 'Patient with hypertension and diabetes. ECG recommended.',
    status: 'accepted',
    createdAt: '2026-09-18',
  },
];

export const appointments: Appointment[] = [
  {
    id: 'appt-1',
    patientId: 'pat-1',
    patientName: 'Amara Okafor',
    facilityId: 'fac-stmary',
    facilityName: "St. Mary's General Hospital",
    department: 'Maternal Care',
    provider: 'Dr. F. Mensah',
    date: '2026-09-25',
    time: '10:30',
    reason: 'Antenatal visit — 24 weeks',
    status: 'confirmed',
  },
  {
    id: 'appt-2',
    patientId: 'pat-2',
    patientName: 'Liam Bennett',
    facilityId: 'fac-citycare',
    facilityName: 'CityCare Medical Center',
    department: 'General Medicine',
    provider: 'Dr. R. Cole',
    date: '2026-09-28',
    time: '09:00',
    reason: 'Diabetes follow-up',
    status: 'confirmed',
  },
];

export const careJourneys: CareJourney[] = [
  {
    id: 'cj-1',
    patientId: 'pat-1',
    title: 'Antenatal Care Journey',
    steps: [
      { id: 's1', label: 'Care request submitted', status: 'done', date: '2026-07-01', detail: 'Described need for pregnancy care' },
      { id: 's2', label: 'Facility selected', status: 'done', date: '2026-07-01', detail: 'Sunrise Community Clinic' },
      { id: 's3', label: 'Pregnancy confirmed', status: 'done', date: '2026-07-01', detail: 'Initial consultation' },
      { id: 's4', label: 'Referral to St. Mary\'s', status: 'done', date: '2026-07-10', detail: 'Referred for antenatal care' },
      { id: 's5', label: 'Antenatal visit — 16 weeks', status: 'done', date: '2026-08-12', detail: 'Routine checkup' },
      { id: 's6', label: 'Ultrasound referral', status: 'current', date: '2026-09-15', detail: '24-week anatomy scan pending' },
      { id: 's7', label: 'Ultrasound appointment', status: 'upcoming', detail: 'Schedule at Radiology' },
      { id: 's8', label: 'Follow-up consultation', status: 'upcoming', detail: 'Review results' },
    ],
  },
  {
    id: 'cj-2',
    patientId: 'pat-2',
    title: 'Cardiac Assessment Journey',
    steps: [
      { id: 's1', label: 'Care request submitted', status: 'done', date: '2026-09-10', detail: 'Diabetes and hypertension management' },
      { id: 's2', label: 'Consultation', status: 'done', date: '2026-09-02', detail: 'General Medicine follow-up' },
      { id: 's3', label: 'Cardiology referral', status: 'current', date: '2026-09-18', detail: 'ECG recommended — accepted' },
      { id: 's4', label: 'Cardiology appointment', status: 'upcoming', detail: 'Pending scheduling' },
      { id: 's5', label: 'ECG / assessment', status: 'upcoming', detail: 'Cardiac workup' },
      { id: 's6', label: 'Follow-up', status: 'upcoming', detail: 'Review findings' },
    ],
  },
];

export const accessPermissions: AccessPermission[] = [
  {
    id: 'perm-1',
    patientId: 'pat-1',
    facilityId: 'fac-stmary',
    facilityName: "St. Mary's General Hospital",
    sharedSections: ['allergies', 'medications', 'medicalHistory', 'maternal'],
    grantedAt: '2026-08-12',
  },
];

export const staff: StaffMember[] = [
  { id: 'stf-1', name: 'Dr. F. Mensah', role: 'Obstetrician', department: 'Maternal Care', facilityId: 'fac-stmary' },
  { id: 'stf-2', name: 'Dr. R. Cole', role: 'General Physician', department: 'General Medicine', facilityId: 'fac-citycare' },
  { id: 'stf-3', name: 'Dr. A. Lee', role: 'General Physician', department: 'General Medicine', facilityId: 'fac-sunrise' },
  { id: 'stf-4', name: 'Nurse J. Park', role: 'Radiology Nurse', department: 'Radiology', facilityId: 'fac-stmary' },
  { id: 'stf-5', name: 'Nurse M. Diaz', role: 'Lab Technician', department: 'Laboratory', facilityId: 'fac-stmary' },
];

export const careRequests: CareRequest[] = [];

export const patientFlow: PatientFlowEntry[] = [
  { department: 'Registration', count: 8 },
  { department: 'General Medicine', count: 14 },
  { department: 'Radiology', count: 6 },
  { department: 'Maternal Care', count: 9 },
  { department: 'Laboratory', count: 4 },
  { department: 'Pharmacy', count: 10 },
];

export const initialState: AppState = {
  role: null,
  currentPatientId: 'pat-1',
  currentFacilityId: 'fac-stmary',
  patients,
  passports,
  facilities,
  services,
  referrals,
  appointments,
  careJourneys,
  accessPermissions,
  staff,
  careRequests,
  patientFlow,
};
