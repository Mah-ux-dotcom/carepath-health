import { useState } from 'react';
import {
  HeartPulse, Home, FileText, Search, Navigation as NavIcon, Route,
  Baby, Share2, AlertCircle, Settings as SettingsIcon, LogOut,
  Search as SearchIcon, Clock, MapPin, Bell,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { PatientPage, Facility, ShareSelection, CareJourney } from '@/types';
import { FacilityCard } from '@/components/FacilityCard';
import { CareIntentCard, NavigationRoute, CareJourneyTimeline, EmptyState, MetricCard, DemoDataBadge } from '@/components/Shared';
import { StatusBadge, SeverityBadge } from '@/components/StatusBadge';
import { AiStatusNote } from '@/components/AiNotice';
import { interpretCareRequest, matchFacilitiesForServiceCategories } from '@/lib/careEngine';
import {
  interpretCareRequestWithAi, type CareNavigatorOutcome, askNavigationQuestion, type NavigationQaOutcome,
  explainCareJourney, type CareJourneyAssistOutcome,
} from '@/lib/ai';

const navItems: { id: PatientPage; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
  { id: 'passport', label: 'Health Passport', icon: <FileText className="w-4 h-4" /> },
  { id: 'find-care', label: 'Find Care', icon: <Search className="w-4 h-4" /> },
  { id: 'navigation', label: 'Hospital Navigation', icon: <NavIcon className="w-4 h-4" /> },
  { id: 'journey', label: 'My Care Journey', icon: <Route className="w-4 h-4" /> },
  { id: 'maternal', label: 'Maternal Care', icon: <Baby className="w-4 h-4" /> },
  { id: 'referrals', label: 'Referrals', icon: <Share2 className="w-4 h-4" /> },
  { id: 'emergency', label: 'Emergency Information', icon: <AlertCircle className="w-4 h-4" /> },
  { id: 'settings', label: 'Settings', icon: <SettingsIcon className="w-4 h-4" /> },
];

interface PatientAppProps {
  page: PatientPage;
  setPage: (p: PatientPage) => void;
  onSwitchRole: () => void;
  selectedFacility: Facility | null;
  setSelectedFacility: (f: Facility | null) => void;
}

export function PatientApp({ page, setPage, onSwitchRole, selectedFacility, setSelectedFacility }: PatientAppProps) {
  const { state } = useApp();
  const patient = state.patients.find((p) => p.id === state.currentPatientId)!;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar — desktop */}
      <aside className="hidden md:flex flex-col w-60 bg-white border-r border-slate-200 fixed h-screen">
        <div className="p-4 border-b border-slate-100 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center">
            <HeartPulse className="w-4.5 h-4.5 text-white" />
          </div>
          <span className="font-bold text-slate-900">CarePath</span>
        </div>
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto" aria-label="Primary navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              aria-current={page === item.id ? 'page' : undefined}
              className={page === item.id ? 'cp-nav-link-active w-full' : 'cp-nav-link w-full'}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-100">
          <div className="px-3 py-2 mb-2">
            <p className="text-xs text-slate-400">Signed in as</p>
            <p className="text-sm font-medium text-slate-700">{patient.name}</p>
          </div>
          <button onClick={onSwitchRole} className="cp-nav-link w-full">
            <LogOut className="w-4 h-4" />
            Switch Role
          </button>
        </div>
      </aside>

      {/* Mobile nav header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-30 bg-white border-b border-slate-200">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-600 flex items-center justify-center">
              <HeartPulse className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-900">CarePath</span>
          </div>
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileNavOpen}
            className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100"
          >
            <div className="space-y-1">
              <div className="w-5 h-0.5 bg-slate-600" />
              <div className="w-5 h-0.5 bg-slate-600" />
              <div className="w-5 h-0.5 bg-slate-600" />
            </div>
          </button>
        </div>
        {mobileNavOpen && (
          <nav className="p-3 border-t border-slate-100 grid grid-cols-3 gap-1" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => { setPage(item.id); setMobileNavOpen(false); }}
                className={`flex flex-col items-center gap-1 p-2 rounded-lg text-xs ${
                  page === item.id ? 'bg-teal-50 text-teal-700' : 'text-slate-600'
                }`}
              >
                {item.icon}
                <span className="text-center leading-tight">{item.label}</span>
              </button>
            ))}
            <button onClick={onSwitchRole} className="flex flex-col items-center gap-1 p-2 rounded-lg text-xs text-slate-600 col-span-3 border-t border-slate-100 mt-1">
              <LogOut className="w-4 h-4" />
              Switch Role
            </button>
          </nav>
        )}
      </div>

      {/* Main content */}
      <main className="flex-1 md:ml-60 pt-14 md:pt-0 min-w-0">
        <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
          {page === 'home' && <PatientHome patient={patient} setPage={setPage} />}
          {page === 'passport' && <HealthPassportView patientId={patient.id} />}
          {page === 'find-care' && <FindCareView selectedFacility={selectedFacility} setSelectedFacility={(f) => { setSelectedFacility(f); setPage('navigation'); }} />}
          {page === 'navigation' && <NavigationView selectedFacility={selectedFacility} setSelectedFacility={setSelectedFacility} />}
          {page === 'journey' && <CareJourneyView patientId={patient.id} />}
          {page === 'maternal' && <MaternalCareView patientId={patient.id} setSelectedFacility={setSelectedFacility} setPage={setPage} />}
          {page === 'referrals' && <ReferralsView patientId={patient.id} />}
          {page === 'emergency' && <EmergencyView patient={patient} />}
          {page === 'settings' && <SettingsView onSwitchRole={onSwitchRole} patientName={patient.name} />}
        </div>
      </main>
    </div>
  );
}

// --- HOME ---
function PatientHome({ patient, setPage }: { patient: { id: string; name: string }; setPage: (p: PatientPage) => void }) {
  const { state } = useApp();
  const [input, setInput] = useState('');
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const myAppts = state.appointments.filter((a) => a.patientId === patient.id);
  const upcomingAppt = myAppts.find((a) => a.status === 'confirmed');
  const myReferrals = state.referrals.filter((r) => r.patientId === patient.id);
  const activeReferral = myReferrals.find((r) => r.status === 'pending' || r.status === 'accepted');
  const myJourney = state.careJourneys.find((j) => j.patientId === patient.id);

  const handleFindCare = () => setPage('find-care');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{greeting}, {patient.name.split(' ')[0]}.</h1>
        <p className="text-slate-500 mt-1">What healthcare do you need today?</p>
      </div>

      {/* Primary care search */}
      <div className="cp-card p-5">
        <label className="cp-label">Describe what you need</label>
        <textarea
          className="cp-input min-h-[80px] resize-none"
          placeholder="e.g. I need an ultrasound, I need antenatal care, My child needs a pediatrician..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <div className="flex flex-wrap gap-2 mt-3">
          {['I need an ultrasound', 'I need antenatal care', 'I need to check my blood pressure', 'I need a laboratory test'].map((ex) => (
            <button
              key={ex}
              onClick={() => setInput(ex)}
              className="text-xs px-2.5 py-1 rounded-md bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
            >
              {ex}
            </button>
          ))}
        </div>
        <div className="flex gap-2 mt-4">
          <button onClick={handleFindCare} className="cp-btn-primary flex-1 sm:flex-initial">
            <SearchIcon className="w-4 h-4" />
            Find Care
          </button>
          <button onClick={() => setPage('emergency')} className="cp-btn-danger flex-1 sm:flex-initial">
            <AlertCircle className="w-4 h-4" />
            Emergency Care
          </button>
        </div>
      </div>

      {/* Quick cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button onClick={() => setPage('passport')} className="cp-card-hover p-4 text-left">
          <FileText className="w-5 h-5 text-teal-600 mb-2" />
          <p className="font-medium text-slate-900 text-sm">My Health Passport</p>
          <p className="text-xs text-slate-500 mt-0.5">Allergies, medications, history</p>
        </button>

        {upcomingAppt ? (
          <button onClick={() => setPage('referrals')} className="cp-card-hover p-4 text-left">
            <Clock className="w-5 h-5 text-blue-600 mb-2" />
            <p className="font-medium text-slate-900 text-sm">Upcoming Appointment</p>
            <p className="text-xs text-slate-500 mt-0.5">{upcomingAppt.date} — {upcomingAppt.department}</p>
          </button>
        ) : (
          <div className="cp-card p-4">
            <Clock className="w-5 h-5 text-slate-300 mb-2" />
            <p className="font-medium text-slate-400 text-sm">No Upcoming Appointment</p>
            <p className="text-xs text-slate-400 mt-0.5">Find care to request one</p>
          </div>
        )}

        {activeReferral ? (
          <button onClick={() => setPage('referrals')} className="cp-card-hover p-4 text-left">
            <Share2 className="w-5 h-5 text-amber-600 mb-2" />
            <p className="font-medium text-slate-900 text-sm">Active Referral</p>
            <p className="text-xs text-slate-500 mt-0.5">{activeReferral.requiredService} — {activeReferral.status}</p>
          </button>
        ) : (
          <div className="cp-card p-4">
            <Share2 className="w-5 h-5 text-slate-300 mb-2" />
            <p className="font-medium text-slate-400 text-sm">No Active Referral</p>
            <p className="text-xs text-slate-400 mt-0.5">None pending</p>
          </div>
        )}

        {myJourney ? (
          <button onClick={() => setPage('journey')} className="cp-card-hover p-4 text-left">
            <Route className="w-5 h-5 text-emerald-600 mb-2" />
            <p className="font-medium text-slate-900 text-sm">Care Journey</p>
            <p className="text-xs text-slate-500 mt-0.5">{myJourney.title}</p>
          </button>
        ) : (
          <div className="cp-card p-4">
            <Route className="w-5 h-5 text-slate-300 mb-2" />
            <p className="font-medium text-slate-400 text-sm">No Care Journey</p>
          </div>
        )}
      </div>
    </div>
  );
}

// --- HEALTH PASSPORT ---
function HealthPassportView({ patientId }: { patientId: string }) {
  const { state, dispatch } = useApp();
  const patient = state.patients.find((p) => p.id === patientId)!;
  const passport = state.passports[patientId];
  const [showShare, setShowShare] = useState(false);
  const [selection, setSelection] = useState<ShareSelection>({
    allergies: true, medications: true, medicalHistory: true, visits: false, maternal: false, testResults: false,
  });
  const [sharedWith, setSharedWith] = useState<string | null>(null);

  const handleShare = (facilityId: string) => {
    const facility = state.facilities.find((f) => f.id === facilityId)!;
    const sections = Object.entries(selection).filter(([, v]) => v).map(([k]) => k);
    dispatch({
      type: 'ADD_PERMISSION',
      permission: {
        id: `perm-${Date.now()}`,
        patientId,
        facilityId,
        facilityName: facility.name,
        sharedSections: sections,
        grantedAt: new Date().toISOString().split('T')[0],
      },
    });
    setSharedWith(facility.name);
    setShowShare(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Health Passport</h1>
          <p className="text-slate-500 mt-1">Your patient-owned digital health record</p>
        </div>
        <button onClick={() => { setShowShare(true); setSharedWith(null); }} className="cp-btn-primary">
          <Share2 className="w-4 h-4" />
          Share Health Information
        </button>
      </div>

      {sharedWith && (
        <div className="cp-card p-4 bg-teal-50 border-teal-200">
          <p className="text-sm text-teal-800 font-medium">
            Information shared with {sharedWith}. The facility will only see the sections you selected.
          </p>
        </div>
      )}

      {/* Personal info */}
      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Personal Information</h2>
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          <div><span className="text-slate-500">Name:</span> <span className="font-medium text-slate-900">{patient.name}</span></div>
          <div><span className="text-slate-500">Date of birth:</span> <span className="font-medium text-slate-900">{patient.dateOfBirth}</span></div>
          <div><span className="text-slate-500">Gender:</span> <span className="font-medium text-slate-900">{patient.gender}</span></div>
          <div><span className="text-slate-500">Blood type:</span> <span className="font-medium text-slate-900">{patient.bloodType}</span></div>
          <div><span className="text-slate-500">Emergency contact:</span> <span className="font-medium text-slate-900">{patient.emergencyContact.name} ({patient.emergencyContact.relationship})</span></div>
          <div><span className="text-slate-500">Emergency phone:</span> <span className="font-medium text-slate-900">{patient.emergencyContact.phone}</span></div>
        </div>
      </div>

      {/* Allergies */}
      <PassportSection title="Allergies" emptyText="No allergies recorded.">
        {passport.allergies.map((a) => (
          <div key={a.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
            <div>
              <p className="text-sm font-medium text-slate-900">{a.name}</p>
              <p className="text-xs text-slate-500">Reaction: {a.reaction}</p>
            </div>
            <SeverityBadge severity={a.severity} />
          </div>
        ))}
      </PassportSection>

      {/* Medications */}
      <PassportSection title="Medications" emptyText="No medications recorded.">
        {passport.medications.map((m) => (
          <div key={m.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
            <div>
              <p className="text-sm font-medium text-slate-900">{m.name} — {m.dosage}</p>
              <p className="text-xs text-slate-500">{m.frequency} • Prescribed by {m.prescriber}</p>
            </div>
            <StatusBadge status={m.status} />
          </div>
        ))}
      </PassportSection>

      {/* Medical history */}
      <PassportSection title="Medical History" emptyText="No medical history recorded.">
        {passport.medicalHistory.map((h) => (
          <div key={h.id} className="py-2 border-b border-slate-100 last:border-0">
            <p className="text-sm font-medium text-slate-900">{h.condition}</p>
            <p className="text-xs text-slate-500">{h.date} — {h.notes}</p>
          </div>
        ))}
      </PassportSection>

      {/* Visits */}
      <PassportSection title="Visits" emptyText="No visits recorded.">
        {passport.visits.map((v) => (
          <div key={v.id} className="py-2 border-b border-slate-100 last:border-0">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-900">{v.facilityName} — {v.department}</p>
              <span className="text-xs text-slate-400">{v.date}</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{v.reason}</p>
            <p className="text-xs text-slate-400 mt-0.5">{v.summary}</p>
          </div>
        ))}
      </PassportSection>

      {/* Tests */}
      <PassportSection title="Tests / Lab Results" emptyText="No test results recorded.">
        {passport.testResults.map((t) => (
          <div key={t.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
            <div>
              <p className="text-sm font-medium text-slate-900">{t.test}</p>
              <p className="text-xs text-slate-500">{t.date} • {t.provider}</p>
            </div>
            <span className="text-sm font-medium text-slate-700">{t.result}</span>
          </div>
        ))}
      </PassportSection>

      {/* Maternal */}
      {passport.maternal && (
        <PassportSection title="Maternal Information" emptyText="">
          <div className="grid sm:grid-cols-2 gap-3 text-sm mb-3">
            <div><span className="text-slate-500">Pregnancy week:</span> <span className="font-medium text-slate-900">{passport.maternal.pregnancyWeek}</span></div>
            <div><span className="text-slate-500">Due date:</span> <span className="font-medium text-slate-900">{passport.maternal.dueDate}</span></div>
            <div><span className="text-slate-500">Gravida/Para:</span> <span className="font-medium text-slate-900">G{passport.maternal.gravida} P{passport.maternal.para}</span></div>
            <div><span className="text-slate-500">Blood type:</span> <span className="font-medium text-slate-900">{passport.maternal.bloodType}</span></div>
          </div>
          <p className="text-xs text-slate-500">{passport.maternal.notes}</p>
        </PassportSection>
      )}

      {/* Share modal */}
      {showShare && (
        <ShareModal
          selection={selection}
          setSelection={setSelection}
          facilities={state.facilities}
          onShare={handleShare}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
}

function PassportSection({ title, emptyText, children }: { title: string; emptyText: string; children: React.ReactNode }) {
  return (
    <div className="cp-card p-5">
      <h2 className="font-semibold text-slate-900 mb-3">{title}</h2>
      {children ? children : <p className="text-sm text-slate-400">{emptyText}</p>}
    </div>
  );
}

function ShareModal({ selection, setSelection, facilities, onShare, onClose }: {
  selection: ShareSelection;
  setSelection: (s: ShareSelection) => void;
  facilities: Facility[];
  onShare: (facilityId: string) => void;
  onClose: () => void;
}) {
  const [facilityId, setFacilityId] = useState(facilities[0]?.id ?? '');
  const sections: { key: keyof ShareSelection; label: string }[] = [
    { key: 'allergies', label: 'Allergies' },
    { key: 'medications', label: 'Current medications' },
    { key: 'medicalHistory', label: 'Relevant medical history' },
    { key: 'visits', label: 'Previous consultation notes' },
    { key: 'maternal', label: 'Maternal information' },
    { key: 'testResults', label: 'Test results' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose} role="presentation">
      <div
        className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-health-info-title"
      >
        <h2 id="share-health-info-title" className="font-semibold text-slate-900 text-lg">Share Health Information</h2>
        <p className="text-sm text-slate-500 mt-1">You control what information is shared with healthcare providers.</p>

        <div className="mt-4 space-y-2">
          {sections.map((s) => (
            <label key={s.key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selection[s.key]}
                onChange={(e) => setSelection({ ...selection, [s.key]: e.target.checked })}
                className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
              />
              <span className="text-sm text-slate-700">{s.label}</span>
            </label>
          ))}
        </div>

        <div className="mt-4">
          <label className="cp-label">Share with</label>
          <select className="cp-input" value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
            {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>

        <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-xs text-slate-500">
            Only the selected sections will be visible to this facility. You can revoke access at any time.
          </p>
        </div>

        <div className="flex gap-2 mt-5">
          <button onClick={() => onShare(facilityId)} className="cp-btn-primary flex-1">Share</button>
          <button onClick={onClose} className="cp-btn-secondary">Cancel</button>
        </div>
      </div>
    </div>
  );
}

// --- FIND CARE ---
function FindCareView({ selectedFacility, setSelectedFacility }: {
  selectedFacility: Facility | null;
  setSelectedFacility: (f: Facility) => void;
}) {
  const { state, dispatch } = useApp();
  const [input, setInput] = useState('');
  const [intent, setIntent] = useState<ReturnType<typeof interpretCareRequest> | null>(null);
  const [loading, setLoading] = useState(false);
  const [filterService, setFilterService] = useState<string>('all');

  // Care Navigator AI interpretation — a separate, additive async request.
  // It never blocks or replaces the deterministic search above: `intent`
  // (and the facilities it matches) is set exactly as before regardless of
  // whether this succeeds, times out, or the AI backend isn't configured.
  const [navOutcome, setNavOutcome] = useState<CareNavigatorOutcome | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const handleSearch = (rawText?: string) => {
    const text = rawText ?? input;
    if (!text.trim()) return;
    setLoading(true);
    setNavOutcome(null);
    setTimeout(() => {
      const result = interpretCareRequest(text);
      setIntent(result);
      const reqId = `req-${Date.now()}`;
      dispatch({
        type: 'ADD_CARE_REQUEST',
        request: {
          id: reqId,
          patientId: state.currentPatientId,
          rawInput: text,
          intent: result,
          createdAt: new Date().toISOString(),
        },
      });
      setLoading(false);
    }, 600);

    setAiLoading(true);
    interpretCareRequestWithAi(text).then((outcome) => {
      setNavOutcome(outcome);
      setAiLoading(false);
    });
  };

  const handleClarify = (answer: string) => {
    const combined = `${input}. ${answer}`.trim();
    setInput(combined);
    handleSearch(combined);
  };

  // The Care Navigator's canonical, deterministically-verified services
  // (never trusted AI text) drive an upgraded multi-service match when
  // available; with a single category this is exactly equivalent to the
  // original single-service filter below, so nothing changes when the AI
  // layer is unavailable — see matchFacilitiesForServiceCategories.
  const canonicalServices = navOutcome && !navOutcome.structured.clarificationNeeded
    ? navOutcome.structured.requestedServices
    : [];
  const canonicalMatchIds = canonicalServices.length > 0
    ? new Set(matchFacilitiesForServiceCategories(state.facilities, state.services, canonicalServices).map((f) => f.id))
    : null;

  const matchingService = intent ? state.services.find((s) => s.category === intent.serviceCategory) : null;
  const matchingFacilities = state.facilities.filter((f) => {
    if (canonicalMatchIds) {
      if (!canonicalMatchIds.has(f.id)) return false;
    } else if (intent && matchingService) {
      if (!f.serviceIds.includes(matchingService.id)) return false;
    }
    if (filterService !== 'all' && !f.serviceIds.includes(filterService)) return false;
    return true;
  }).sort((a, b) => a.distanceKm - b.distanceKm);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Find Care</h1>
        <p className="text-slate-500 mt-1">Describe what you need — we'll find the right place.</p>
      </div>

      <div className="cp-card p-5">
        <label className="cp-label">What healthcare do you need?</label>
        <textarea
          className="cp-input min-h-[80px] resize-none"
          placeholder="e.g. I need an ultrasound and I would like somewhere nearby that provides it"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button onClick={() => handleSearch()} disabled={!input.trim() || loading} className="cp-btn-primary mt-3 w-full sm:w-auto">
          <SearchIcon className="w-4 h-4" />
          {loading ? 'Searching...' : 'Find Care'}
        </button>
      </div>

      {loading && (
        <div className="cp-card p-8 text-center">
          <div className="w-8 h-8 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading care results...</p>
        </div>
      )}

      {intent && !loading && (
        <CareIntentCard
          intent={intent.intent}
          requiredService={intent.requiredService}
          urgency={intent.urgency}
          warning={intent.warning}
        />
      )}

      {aiLoading && (
        <div className="cp-card p-5 flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-teal-600 border-t-transparent rounded-full animate-spin flex-shrink-0" />
          <p className="text-sm text-slate-500">Understanding your request…</p>
        </div>
      )}

      {navOutcome && !aiLoading && navOutcome.structured.clarificationNeeded && (
        <ClarificationCard
          question={navOutcome.structured.clarificationQuestion}
          onSubmit={handleClarify}
        />
      )}

      {navOutcome && !aiLoading && !navOutcome.structured.clarificationNeeded && (
        <CareNavigatorInterpretationCard outcome={navOutcome} services={state.services} />
      )}

      {intent && !loading && (
        <div>
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h2 className="font-semibold text-slate-900">
              {canonicalMatchIds ? 'Facilities matching your care needs' : 'Matching Facilities'} {matchingFacilities.length > 0 && <span className="text-slate-400 font-normal">({matchingFacilities.length})</span>}
            </h2>
            <select className="text-sm cp-input py-1.5 w-auto" value={filterService} onChange={(e) => setFilterService(e.target.value)}>
              <option value="all">All services</option>
              {state.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          {matchingFacilities.length === 0 ? (
            <EmptyState
              icon={<MapPin className="w-6 h-6" />}
              title="No nearby facilities"
              message="No facilities match your request. Try describing a different type of care."
            />
          ) : (
            <div className="space-y-3">
              {matchingFacilities.map((f) => (
                <FacilityCard
                  key={f.id}
                  facility={f}
                  services={state.services}
                  requiredServiceId={matchingService?.id}
                  selected={selectedFacility?.id === f.id}
                  onSelect={setSelectedFacility}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {!intent && !loading && (
        <EmptyState
          icon={<SearchIcon className="w-6 h-6" />}
          title="Start your care search"
          message="Describe what healthcare you need above and we'll match you with nearby facilities."
        />
      )}
    </div>
  );
}

const PATIENT_TYPE_LABELS: Record<string, string> = {
  maternal: 'Maternal',
  child: 'Child',
  adult: 'Adult',
  general: 'General',
};

function CareNavigatorInterpretationCard({ outcome, services }: {
  outcome: CareNavigatorOutcome;
  services: { category: string; name: string }[];
}) {
  const { structured, kind, disclaimerOrNotice } = outcome;
  const serviceLabel = (category: string) => services.find((s) => s.category === category)?.name ?? category;

  return (
    <div className="cp-card p-5">
      <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Care needed</p>
          <h3 className="font-semibold text-slate-900 text-lg">{structured.careIntent}</h3>
        </div>
        <AiStatusNote kind={kind} text={disclaimerOrNotice} />
      </div>

      {structured.requestedServices.length > 0 && (
        <div className="mb-3">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Services</p>
          <ul className="space-y-1">
            {structured.requestedServices.map((cat) => (
              <li key={cat} className="text-sm text-slate-700 flex gap-2">
                <span className="text-slate-300">•</span>
                <span>{serviceLabel(cat)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {structured.unresolvedServices.length > 0 && (
        <p className="text-xs text-slate-400 mb-3">
          Not recognized as a specific service: {structured.unresolvedServices.join(', ')}
        </p>
      )}

      <div className="flex flex-wrap gap-4">
        {structured.patientType && (
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Patient type</p>
            <p className="text-sm text-slate-700">{PATIENT_TYPE_LABELS[structured.patientType] ?? structured.patientType}</p>
          </div>
        )}
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Urgency</p>
          <StatusBadge status={structured.urgency} />
        </div>
      </div>
    </div>
  );
}

function ClarificationCard({ question, onSubmit }: { question: string | null; onSubmit: (answer: string) => void }) {
  const [answer, setAnswer] = useState('');

  return (
    <div className="cp-card p-5 border-amber-200 bg-amber-50/40">
      <h3 className="font-semibold text-slate-900">Help us find the right care</h3>
      <p className="text-sm text-slate-600 mt-1">I can help with that, but I need a little more information.</p>
      {question && (
        <p className="text-sm text-slate-700 mt-2"><span className="text-slate-500">Question: </span>{question}</p>
      )}
      <div className="flex flex-col sm:flex-row gap-2 mt-3">
        <input
          className="cp-input"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Type your answer..."
        />
        <button
          onClick={() => answer.trim() && onSubmit(answer.trim())}
          disabled={!answer.trim()}
          className="cp-btn-primary sm:w-auto"
        >
          Continue
        </button>
      </div>
    </div>
  );
}

// --- NAVIGATION ---
function NavigationView({ selectedFacility, setSelectedFacility }: { selectedFacility: Facility | null; setSelectedFacility: (f: Facility) => void }) {
  const { state } = useApp();
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');

  // Grounded Navigation Q&A — a separate, additive concern, declared here
  // (not after the early return below) so this component's hook order
  // stays stable across the "no facility selected" <-> "facility
  // selected" transition. It never changes what the rest of this view
  // renders; it only answers ad hoc questions about the same facility's
  // existing canonical data.
  const [question, setQuestion] = useState('');
  const [qaOutcome, setQaOutcome] = useState<NavigationQaOutcome | null>(null);
  const [qaLoading, setQaLoading] = useState(false);

  if (!selectedFacility) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-slate-900">Hospital Navigation</h1>
        <EmptyState
          icon={<NavIcon className="w-6 h-6" />}
          title="No facility selected"
          message="Go to Find Care and choose a facility to see internal navigation directions."
        />
        <div className="cp-card p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Or select a facility directly</h2>
          <div className="space-y-3">
            {state.facilities.map((f) => (
              <FacilityCard key={f.id} facility={f} services={state.services} onSelect={setSelectedFacility} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const facilityServices = state.services.filter((s) => selectedFacility.serviceIds.includes(s.id));
  const service = facilityServices.find((s) => s.id === selectedServiceId) ?? facilityServices[0];
  const matchingDept = selectedFacility.departments.find((d) => service && d.serviceIds.includes(service.id));

  const handleAsk = async () => {
    if (!question.trim()) return;
    setQaLoading(true);
    const outcome = await askNavigationQuestion({ question, facility: selectedFacility, services: state.services });
    setQaOutcome(outcome);
    setQaLoading(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hospital Navigation</h1>
        <p className="text-slate-500 mt-1">{selectedFacility.name} <DemoDataBadge /></p>
      </div>

      <div className="cp-card p-5">
        <label className="cp-label">Select service</label>
        <select className="cp-input" value={selectedServiceId || service?.id || ''} onChange={(e) => setSelectedServiceId(e.target.value)}>
          {facilityServices.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      {service && matchingDept ? (
        <div className="grid lg:grid-cols-2 gap-6">
          <NavigationRoute steps={selectedFacility.navigationRoute} destination={`${matchingDept.name} — ${matchingDept.building}, Floor ${matchingDept.floor}, Room ${matchingDept.room}`} />

          <div className="space-y-4">
            <div className="cp-card p-5">
              <h2 className="font-semibold text-slate-900 mb-3">Department Details</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-slate-500">Department</dt><dd className="font-medium text-slate-900">{matchingDept.name}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Building</dt><dd className="font-medium text-slate-900">{matchingDept.building}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Floor</dt><dd className="font-medium text-slate-900">{matchingDept.floor}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Room</dt><dd className="font-medium text-slate-900">{matchingDept.room}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Check-in</dt><dd className="font-medium text-slate-900">Registration Desk</dd></div>
                <div className="flex justify-between items-center"><dt className="text-slate-500">Availability</dt><dd><StatusBadge status={matchingDept.availability} /></dd></div>
              </dl>
            </div>

            <div className="cp-card p-5">
              <h2 className="font-semibold text-slate-900 mb-3">Facility Locations</h2>
              <div className="space-y-2">
                {selectedFacility.locations.map((loc) => (
                  <div key={loc.id} className="flex items-start gap-2 p-2 rounded-lg bg-slate-50">
                    <MapPin className="w-4 h-4 text-teal-600 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-slate-900">{loc.name}</p>
                      <p className="text-xs text-slate-500">{loc.building} • Floor {loc.floor} • Room {loc.room}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{loc.instructions}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <EmptyState icon={<MapPin className="w-6 h-6" />} title="No department found" message="This facility may not have a department mapped for this service yet." />
      )}

      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-1">Ask about this facility</h2>
        <p className="text-sm text-slate-500 mb-3">Ask a simple question and we'll answer using this facility's own navigation data.</p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="cp-input"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Where do I go for an ultrasound?"
          />
          <button onClick={handleAsk} disabled={!question.trim() || qaLoading} className="cp-btn-primary sm:w-auto">
            {qaLoading ? 'Thinking...' : 'Ask'}
          </button>
        </div>

        {qaOutcome && !qaLoading && (
          <NavigationQaCard outcome={qaOutcome} />
        )}
      </div>
    </div>
  );
}

function NavigationQaCard({ outcome }: { outcome: NavigationQaOutcome }) {
  const { result, kind } = outcome;

  return (
    <div className="mt-4 pt-4 border-t border-slate-100">
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <h3 className="font-semibold text-slate-900 text-sm">Navigation Assistant</h3>
        {kind === 'ai' && <AiStatusNote kind="ai" text="AI-assisted navigation — verify against facility signage." />}
        {kind === 'mock' && <AiStatusNote kind="mock" text="Demo AI mode — no real AI model was called." />}
        {kind === 'fallback' && <AiStatusNote kind="fallback" text="Deterministic navigation — AI unavailable" />}
      </div>

      {result.clarificationNeeded ? (
        <p className="text-sm text-slate-600">{result.clarificationQuestion ?? 'Could you rephrase your question?'}</p>
      ) : (
        <>
          <p className="font-medium text-slate-900">{result.destinationLabel}</p>
          <p className="text-sm text-slate-500 mt-0.5">
            {result.building} → Floor {result.floor} → Room {result.room}
          </p>
          {result.answer && <p className="text-sm text-slate-600 mt-2">{result.answer}</p>}
          {result.routeSteps.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Route</p>
              <ol className="space-y-1 list-decimal list-inside">
                {result.routeSteps.map((step, i) => (
                  <li key={i} className="text-sm text-slate-700">{step}</li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// --- CARE JOURNEY ---
function CareJourneyView({ patientId }: { patientId: string }) {
  const { state } = useApp();
  const journeys = state.careJourneys.filter((j) => j.patientId === patientId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Care Journey</h1>
        <p className="text-slate-500 mt-1">Track your healthcare journey from request to follow-up.</p>
      </div>

      {journeys.length === 0 ? (
        <EmptyState icon={<Route className="w-6 h-6" />} title="No care journeys yet" message="Your care journey will appear here once you start finding care." />
      ) : (
        journeys.map((j) => <CareJourneyCard key={j.id} journey={j} />)
      )}
    </div>
  );
}

function CareJourneyCard({ journey }: { journey: CareJourney }) {
  const [outcome, setOutcome] = useState<CareJourneyAssistOutcome | null>(null);
  const [loading, setLoading] = useState(false);

  const handleExplain = async () => {
    setLoading(true);
    const result = await explainCareJourney(journey);
    setOutcome(result);
    setLoading(false);
  };

  return (
    <div className="cp-card p-5">
      <h2 className="font-semibold text-slate-900 mb-4">{journey.title}</h2>
      <CareJourneyTimeline steps={journey.steps} />

      <div className="mt-5 pt-4 border-t border-slate-100">
        <h3 className="font-semibold text-slate-900 text-sm mb-1">Understand your care journey</h3>
        <p className="text-xs text-slate-500 mb-3">Get a plain-language explanation based only on your recorded journey.</p>
        <button onClick={handleExplain} disabled={loading} className="cp-btn-secondary text-sm">
          {loading ? 'Thinking...' : 'What happens next?'}
        </button>

        {outcome && !loading && <CareJourneyExplanationCard outcome={outcome} />}
      </div>
    </div>
  );
}

function CareJourneyExplanationCard({ outcome }: { outcome: CareJourneyAssistOutcome }) {
  const { result, kind } = outcome;

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <p className="text-sm font-medium text-slate-900">Your journey, explained</p>
        {kind === 'ai' && <AiStatusNote kind="ai" text="AI-assisted explanation — based only on your recorded care journey." />}
        {kind === 'mock' && <AiStatusNote kind="mock" text="Demo AI mode — no real AI model was called." />}
        {kind === 'fallback' && <AiStatusNote kind="fallback" text="Deterministic journey summary — AI unavailable" />}
      </div>

      <p className="text-sm text-slate-700 mb-3">{result.summary}</p>

      <div className="grid sm:grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Current stage</p>
          <p className="text-slate-800">{result.currentStep?.label ?? 'None recorded'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Next recorded step</p>
          <p className="text-slate-800">{result.nextKnownAction?.label ?? 'No next step has been recorded yet.'}</p>
        </div>
      </div>
    </div>
  );
}

// --- MATERNAL CARE ---
function MaternalCareView({ patientId, setSelectedFacility, setPage }: {
  patientId: string;
  setSelectedFacility: (f: Facility) => void;
  setPage: (p: PatientPage) => void;
}) {
  const { state } = useApp();
  const passport = state.passports[patientId];
  const maternal = passport.maternal;
  const maternalFacilities = state.facilities.filter((f) => f.serviceIds.includes('svc-maternal'));
  const maternalReferrals = state.referrals.filter((r) => r.patientId === patientId && (r.requiredService.toLowerCase().includes('antenatal') || r.requiredService.toLowerCase().includes('maternal') || r.requiredService.toLowerCase().includes('ultrasound')));
  const maternalAppts = state.appointments.filter((a) => a.patientId === patientId && a.department.toLowerCase().includes('maternal'));

  if (!maternal) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-slate-900">Maternal Care</h1>
        <EmptyState icon={<Baby className="w-6 h-6" />} title="No maternal information" message="Maternal care information will appear here when available." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Maternal Care</h1>
        <p className="text-slate-500 mt-1">A specialized care module for your pregnancy journey.</p>
      </div>

      {/* Pregnancy info */}
      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Pregnancy Information</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3 rounded-lg bg-teal-50">
            <p className="text-xs text-teal-600 font-medium uppercase">Gestational Stage</p>
            <p className="text-xl font-bold text-teal-900 mt-1">{maternal.pregnancyWeek} weeks</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50">
            <p className="text-xs text-slate-500 font-medium uppercase">Due Date</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{maternal.dueDate}</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50">
            <p className="text-xs text-slate-500 font-medium uppercase">Gravida / Para</p>
            <p className="text-xl font-bold text-slate-900 mt-1">G{maternal.gravida} P{maternal.para}</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50">
            <p className="text-xs text-slate-500 font-medium uppercase">Blood Type</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{maternal.bloodType}</p>
          </div>
        </div>
        <p className="text-sm text-slate-500 mt-3">{maternal.notes}</p>
      </div>

      {/* Maternal journey */}
      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Maternal Care Journey</h2>
        <CareJourneyTimeline steps={[
          { id: 'mj1', label: 'Pregnancy registered', status: 'done', date: '2026-07-01', detail: 'Confirmed at Sunrise Community Clinic' },
          { id: 'mj2', label: 'First antenatal appointment', status: 'done', date: '2026-08-12', detail: '16-week check at St. Mary\'s' },
          { id: 'mj3', label: 'Consultation', status: 'done', date: '2026-08-12', detail: 'Routine antenatal consultation' },
          { id: 'mj4', label: 'Required tests', status: 'done', date: '2026-08-12', detail: 'Blood work completed' },
          { id: 'mj5', label: 'Ultrasound (24-week scan)', status: 'current', detail: 'Referral pending' },
          { id: 'mj6', label: 'Follow-up', status: 'upcoming', detail: 'Review ultrasound results' },
        ]} />
      </div>

      {/* Antenatal visits */}
      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Antenatal Visits</h2>
        {maternal.antenatalVisits.map((v) => (
          <div key={v.id} className="flex items-start justify-between py-2 border-b border-slate-100 last:border-0">
            <div>
              <p className="text-sm font-medium text-slate-900">{v.date}</p>
              <p className="text-xs text-slate-500">{v.facility}</p>
              <p className="text-xs text-slate-400 mt-0.5">{v.notes}</p>
            </div>
            <StatusBadge status="completed" label="Done" />
          </div>
        ))}
      </div>

      {/* Appointments + Referrals */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="cp-card p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Upcoming Visit</h2>
          {maternalAppts.length > 0 ? maternalAppts.map((a) => (
            <div key={a.id} className="text-sm">
              <p className="font-medium text-slate-900">{a.date} at {a.time}</p>
              <p className="text-slate-500">{a.facilityName} — {a.department}</p>
              <p className="text-slate-400 text-xs mt-0.5">{a.reason}</p>
            </div>
          )) : <p className="text-sm text-slate-400">No upcoming maternal appointments.</p>}
        </div>
        <div className="cp-card p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Maternal Referrals</h2>
          {maternalReferrals.length > 0 ? maternalReferrals.map((r) => (
            <div key={r.id} className="text-sm">
              <p className="font-medium text-slate-900">{r.requiredService}</p>
              <p className="text-slate-500">{r.destinationFacilityName}</p>
              <div className="mt-1"><StatusBadge status={r.status} /></div>
            </div>
          )) : <p className="text-sm text-slate-400">No maternal referrals.</p>}
        </div>
      </div>

      {/* Nearby maternal facilities */}
      <div>
        <h2 className="font-semibold text-slate-900 mb-3">Nearby Maternal Care Facilities</h2>
        <div className="space-y-3">
          {maternalFacilities.map((f) => (
            <FacilityCard key={f.id} facility={f} services={state.services} onSelect={(fac) => { setSelectedFacility(fac); setPage('navigation'); }} />
          ))}
        </div>
      </div>
    </div>
  );
}

// --- REFERRALS ---
function ReferralsView({ patientId }: { patientId: string }) {
  const { state } = useApp();
  const referrals = state.referrals.filter((r) => r.patientId === patientId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Referrals</h1>
        <p className="text-slate-500 mt-1">Your incoming and outgoing referrals.</p>
      </div>

      {referrals.length === 0 ? (
        <EmptyState icon={<Share2 className="w-6 h-6" />} title="No referrals" message="When a healthcare worker refers you to a facility, it will appear here." />
      ) : (
        referrals.map((r) => (
          <div key={r.id} className="cp-card p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h3 className="font-semibold text-slate-900">{r.requiredService}</h3>
                <p className="text-sm text-slate-500 mt-0.5">{r.reason}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <StatusBadge status={r.status} />
                <StatusBadge status={r.priority} />
              </div>
            </div>
            <dl className="grid sm:grid-cols-2 gap-2 text-sm">
              <div><dt className="text-slate-500 inline">From: </dt><dd className="inline font-medium text-slate-900">{r.referringProvider}</dd></div>
              <div><dt className="text-slate-500 inline">To: </dt><dd className="inline font-medium text-slate-900">{r.destinationFacilityName}</dd></div>
              <div><dt className="text-slate-500 inline">Date: </dt><dd className="inline font-medium text-slate-900">{r.createdAt}</dd></div>
            </dl>
            {r.notes && <p className="text-sm text-slate-500 mt-2 p-2 bg-slate-50 rounded">{r.notes}</p>}
          </div>
        ))
      )}
    </div>
  );
}

// --- EMERGENCY ---
function EmergencyView({ patient }: { patient: { emergencyContact: { name: string; phone: string; relationship: string }; bloodType: string; preferredEmergencyFacilityId: string; id: string } }) {
  const { state } = useApp();
  const passport = state.passports[patient.id];
  const emergencyFacility = state.facilities.find((f) => f.id === patient.preferredEmergencyFacilityId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Emergency Information</h1>
        <p className="text-slate-500 mt-1">Critical information available when it matters most.</p>
      </div>

      <div className="cp-card p-5 bg-red-50 border-red-200">
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <h2 className="font-semibold text-red-900">In an emergency</h2>
        </div>
        <p className="text-sm text-red-800">
          If you are experiencing a medical emergency, contact your local emergency number immediately. CarePath does not diagnose emergencies.
        </p>
      </div>

      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Emergency Contact</h2>
        <div className="text-sm space-y-1">
          <p><span className="text-slate-500">Name: </span><span className="font-medium text-slate-900">{patient.emergencyContact.name}</span></p>
          <p><span className="text-slate-500">Relationship: </span><span className="font-medium text-slate-900">{patient.emergencyContact.relationship}</span></p>
          <p><span className="text-slate-500">Phone: </span><span className="font-medium text-slate-900">{patient.emergencyContact.phone}</span></p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        <div className="cp-card p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Important Allergies</h2>
          {passport.allergies.length > 0 ? passport.allergies.map((a) => (
            <div key={a.id} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
              <span className="text-sm font-medium text-slate-900">{a.name}</span>
              <SeverityBadge severity={a.severity} />
            </div>
          )) : <p className="text-sm text-slate-400">None recorded</p>}
        </div>

        <div className="cp-card p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Current Medications</h2>
          {passport.medications.filter((m) => m.status === 'active').map((m) => (
            <div key={m.id} className="py-1.5 border-b border-slate-100 last:border-0">
              <p className="text-sm font-medium text-slate-900">{m.name} {m.dosage}</p>
              <p className="text-xs text-slate-500">{m.frequency}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Important Conditions</h2>
        {passport.medicalHistory.length > 0 ? passport.medicalHistory.map((h) => (
          <div key={h.id} className="py-1.5 border-b border-slate-100 last:border-0">
            <p className="text-sm font-medium text-slate-900">{h.condition}</p>
            <p className="text-xs text-slate-500">{h.date} — {h.notes}</p>
          </div>
        )) : <p className="text-sm text-slate-400">None recorded</p>}
      </div>

      {emergencyFacility && (
        <div className="cp-card p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Preferred Emergency Facility</h2>
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-red-600 mt-0.5" />
            <div>
              <p className="font-medium text-slate-900">{emergencyFacility.name}</p>
              <p className="text-sm text-slate-500">{emergencyFacility.address}</p>
              <p className="text-sm text-slate-500">{emergencyFacility.contact} • {emergencyFacility.hours}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- SETTINGS ---
function SettingsView({ onSwitchRole, patientName }: { onSwitchRole: () => void; patientName: string }) {
  const { state, dispatch } = useApp();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Settings</h1>

      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Demo Patient</h2>
        <p className="text-sm text-slate-500 mb-3">Switch between demo patient profiles.</p>
        <div className="space-y-2">
          {state.patients.map((p) => (
            <button
              key={p.id}
              onClick={() => dispatch({ type: 'SET_PATIENT', patientId: p.id })}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                state.currentPatientId === p.id ? 'border-teal-400 bg-teal-50' : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <p className="text-sm font-medium text-slate-900">{p.name}</p>
              <p className="text-xs text-slate-500">{p.gender} • DOB {p.dateOfBirth}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Privacy & Consent</h2>
        <p className="text-sm text-slate-500">
          You control what health information is shared with healthcare providers. Access can be revoked at any time from the Health Passport.
        </p>
        <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
          <Bell className="w-4 h-4 text-teal-600" />
          Signed in as {patientName}
        </div>
      </div>

      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Switch Role</h2>
        <p className="text-sm text-slate-500 mb-3">Switch to the provider or administrator experience.</p>
        <button onClick={onSwitchRole} className="cp-btn-secondary">
          <LogOut className="w-4 h-4" />
          Switch Role
        </button>
      </div>
    </div>
  );
}
