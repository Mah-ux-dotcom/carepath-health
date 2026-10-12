import { useState } from 'react';
import {
  HeartPulse, LayoutDashboard, Users, Share2, Building, Stethoscope, Map,
  CalendarClock, Activity, FileText, UserCog, Settings as SettingsIcon, LogOut,
  Plus, Check, Clock, AlertCircle, ShieldCheck, Lock, Sparkles, ArrowRight,
  RefreshCw, Copy, CopyCheck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { ProviderPage, Referral, Appointment, Facility, ServiceItem, ServiceAvailability, AccessPermission, HealthPassport, CareJourney } from '@/types';
import { MetricCard, EmptyState, DemoDataBadge, CareJourneyTimeline } from '@/components/Shared';
import { StatusBadge, ReferralStatusBadge, AppointmentStatusBadge } from '@/components/StatusBadge';
import {
  buildAuthorizedPassportPayload, requestPatientSummary, type PatientSummaryOutcome,
  requestReferralDraft, type ReferralDraftOutcome, type ReferralDraft,
  explainCareJourney, type CareJourneyAssistOutcome,
} from '@/lib/ai';
import { AiDisclaimerBadge, AiMockBadge, DeterministicFallbackBadge, AiPrivacyFootnote, AiStatusNote } from '@/components/AiNotice';

const navItems: { id: ProviderPage; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'patients', label: 'Patients', icon: <Users className="w-4 h-4" /> },
  { id: 'referrals', label: 'Referrals', icon: <Share2 className="w-4 h-4" /> },
  { id: 'departments', label: 'Departments', icon: <Building className="w-4 h-4" /> },
  { id: 'services', label: 'Services', icon: <Stethoscope className="w-4 h-4" /> },
  { id: 'map', label: 'Facility Map', icon: <Map className="w-4 h-4" /> },
  { id: 'appointments', label: 'Appointments', icon: <CalendarClock className="w-4 h-4" /> },
  { id: 'flow', label: 'Patient Flow', icon: <Activity className="w-4 h-4" /> },
  { id: 'health-info', label: 'Health Information', icon: <FileText className="w-4 h-4" /> },
  { id: 'staff', label: 'Staff', icon: <UserCog className="w-4 h-4" /> },
  { id: 'settings', label: 'Settings', icon: <SettingsIcon className="w-4 h-4" /> },
];

interface ProviderAppProps {
  page: ProviderPage;
  setPage: (p: ProviderPage) => void;
  onSwitchRole: () => void;
  isAdmin: boolean;
}

export function ProviderApp({ page, setPage, onSwitchRole, isAdmin }: ProviderAppProps) {
  const { state } = useApp();
  const facility = state.facilities.find((f) => f.id === state.currentFacilityId)!;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const title = isAdmin ? 'Hospital Administrator Portal' : 'Healthcare Provider Portal';
  const subtitle = isAdmin ? 'Manage your facility, services, and patient flow.' : 'Connected care. Better patient journeys.';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 bg-white border-r border-slate-200 fixed h-screen">
        <div className="p-4 border-b border-slate-100">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center">
              <HeartPulse className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="font-bold text-slate-900">CarePath</span>
          </div>
          <p className="text-xs text-slate-400 pl-10">{isAdmin ? 'Administrator' : 'Provider'}</p>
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
            <p className="text-xs text-slate-400">Facility</p>
            <p className="text-sm font-medium text-slate-700 truncate">{facility.name}</p>
          </div>
          <button onClick={onSwitchRole} className="cp-nav-link w-full">
            <LogOut className="w-4 h-4" />
            Switch Role
          </button>
        </div>
      </aside>

      {/* Mobile nav */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-white border-b border-slate-200">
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
          <nav className="p-3 border-t border-slate-100 grid grid-cols-3 gap-1 max-h-[70vh] overflow-y-auto" aria-label="Mobile navigation">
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

      <main className="flex-1 lg:ml-60 pt-14 lg:pt-0 min-w-0">
        <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
          {page === 'overview' && <Overview isAdmin={isAdmin} title={title} subtitle={subtitle} setPage={setPage} />}
          {page === 'patients' && <PatientsView />}
          {page === 'referrals' && <ReferralsView />}
          {page === 'departments' && <DepartmentsView />}
          {page === 'services' && <ServicesView />}
          {page === 'map' && <FacilityMapView />}
          {page === 'appointments' && <AppointmentsView />}
          {page === 'flow' && <PatientFlowView />}
          {page === 'health-info' && <HealthInfoView />}
          {page === 'staff' && <StaffView />}
          {page === 'settings' && <SettingsView onSwitchRole={onSwitchRole} />}
        </div>
      </main>
    </div>
  );
}

// --- OVERVIEW ---
function Overview({ isAdmin, title, subtitle, setPage }: { isAdmin: boolean; title: string; subtitle: string; setPage: (p: ProviderPage) => void }) {
  const { state } = useApp();
  const facility = state.facilities.find((f) => f.id === state.currentFacilityId)!;
  const todaysAppts = state.appointments.filter((a) => a.facilityId === facility.id);
  const pendingReferrals = state.referrals.filter((r) => r.destinationFacilityId === facility.id && r.status === 'pending');
  const acceptedReferrals = state.referrals.filter((r) => r.destinationFacilityId === facility.id && r.status === 'accepted');
  const activeJourneys = state.careJourneys.filter((j) => j.steps.some((s) => s.status === 'current'));
  const awaitingCare = state.patientFlow.reduce((sum, p) => sum + p.count, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-slate-500 mt-1">{subtitle}</p>
        <div className="mt-2 flex items-center gap-2">
          <DemoDataBadge />
          <span className="text-xs text-slate-400">Facility: {facility.name}</span>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard label="Patients Today" value={todaysAppts.length} icon={<Users className="w-5 h-5" />} accent="teal" />
        <MetricCard label="Pending Referrals" value={pendingReferrals.length} icon={<Share2 className="w-5 h-5" />} accent="amber" />
        <MetricCard label="Active Journeys" value={activeJourneys.length} icon={<Activity className="w-5 h-5" />} accent="blue" />
        <MetricCard label="Appointments" value={todaysAppts.length} icon={<CalendarClock className="w-5 h-5" />} accent="emerald" />
        <MetricCard label="Awaiting Care" value={awaitingCare} icon={<Clock className="w-5 h-5" />} accent="red" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Patient flow */}
        <div className="cp-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">Patient Flow</h2>
            <button onClick={() => setPage('flow')} className="text-sm text-teal-600 font-medium flex items-center gap-1">
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            {state.patientFlow.map((p) => {
              const max = Math.max(...state.patientFlow.map((x) => x.count));
              return (
                <div key={p.department} className="flex items-center gap-3">
                  <span className="text-sm text-slate-600 w-32 truncate">{p.department}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-6 overflow-hidden">
                    <div className="bg-teal-500 h-full rounded-full flex items-center justify-end px-2" style={{ width: `${(p.count / max) * 100}%` }}>
                      <span className="text-xs text-white font-medium">{p.count}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pending referrals */}
        <div className="cp-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">Pending Referrals</h2>
            <button onClick={() => setPage('referrals')} className="text-sm text-teal-600 font-medium flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {pendingReferrals.length === 0 ? (
            <p className="text-sm text-slate-400">No pending referrals.</p>
          ) : (
            <div className="space-y-3">
              {pendingReferrals.map((r) => (
                <div key={r.id} className="flex items-center justify-between p-3 rounded-lg bg-amber-50">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{r.patientName}</p>
                    <p className="text-xs text-slate-500">{r.requiredService} — {r.reason}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Facility status */}
      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Facility Status</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {facility.departments.map((d) => (
            <div key={d.id} className="p-3 rounded-lg border border-slate-200">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-900">{d.name}</p>
                <StatusBadge status={d.availability} />
              </div>
              <p className="text-xs text-slate-500 mt-1">{d.building} • Floor {d.floor} • Room {d.room}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// --- PATIENTS ---
function PatientsView() {
  const { state } = useApp();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreateReferral, setShowCreateReferral] = useState(false);

  const selected = state.patients.find((p) => p.id === selectedId);
  const selectedPassport = selected ? state.passports[selected.id] : null;
  const permission = selected ? state.accessPermissions.find((p) => p.patientId === selected.id && p.facilityId === state.currentFacilityId) : null;
  // Facility-scoped, active referrals only — never referrals sent to other
  // facilities. This is what the AI Copilot is allowed to know about
  // referrals; it never sees the patient's full referral history.
  const activeReferralsAtThisFacility = selected
    ? state.referrals.filter((r) => r.patientId === selected.id && r.destinationFacilityId === state.currentFacilityId && (r.status === 'pending' || r.status === 'accepted'))
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Patients</h1>
        <p className="text-slate-500 mt-1">Select a patient to view their authorized health information.</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="space-y-2">
          {state.patients.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                selectedId === p.id ? 'border-teal-400 bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <p className="text-sm font-medium text-slate-900">{p.name}</p>
              <p className="text-xs text-slate-500">{p.gender} • {p.dateOfBirth}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2">
          {selected && selectedPassport ? (
            <div className="space-y-4">
              <div className="cp-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold text-slate-900">{selected.name}</h2>
                  {permission ? (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Access granted by patient
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
                      <Lock className="w-3.5 h-3.5" />
                      No access granted
                    </span>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-2 text-sm">
                  <div><span className="text-slate-500">DOB: </span><span className="font-medium text-slate-900">{selected.dateOfBirth}</span></div>
                  <div><span className="text-slate-500">Blood type: </span><span className="font-medium text-slate-900">{selected.bloodType}</span></div>
                  <div><span className="text-slate-500">Emergency: </span><span className="font-medium text-slate-900">{selected.emergencyContact.name}</span></div>
                </div>
              </div>

              {permission ? (
                <>
                  {permission.sharedSections.includes('allergies') && (
                    <div className="cp-card p-5">
                      <h3 className="font-semibold text-slate-900 mb-2 text-sm">Allergies</h3>
                      {selectedPassport.allergies.map((a) => (
                        <div key={a.id} className="flex justify-between py-1.5 border-b border-slate-100 last:border-0 text-sm">
                          <span className="text-slate-700">{a.name} — {a.reaction}</span>
                          <StatusBadge status={a.severity} />
                        </div>
                      ))}
                      {selectedPassport.allergies.length === 0 && <p className="text-sm text-slate-400">None recorded</p>}
                    </div>
                  )}

                  {permission.sharedSections.includes('medications') && (
                    <div className="cp-card p-5">
                      <h3 className="font-semibold text-slate-900 mb-2 text-sm">Current Medications</h3>
                      {selectedPassport.medications.filter((m) => m.status === 'active').map((m) => (
                        <div key={m.id} className="py-1.5 border-b border-slate-100 last:border-0 text-sm">
                          <span className="text-slate-700 font-medium">{m.name} {m.dosage}</span>
                          <span className="text-slate-500"> — {m.frequency}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {permission.sharedSections.includes('medicalHistory') && (
                    <div className="cp-card p-5">
                      <h3 className="font-semibold text-slate-900 mb-2 text-sm">Medical History</h3>
                      {selectedPassport.medicalHistory.map((h) => (
                        <div key={h.id} className="py-1.5 border-b border-slate-100 last:border-0 text-sm">
                          <span className="text-slate-700 font-medium">{h.condition}</span>
                          <span className="text-slate-500"> ({h.date}) — {h.notes}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {permission.sharedSections.includes('maternal') && selectedPassport.maternal && (
                    <div className="cp-card p-5">
                      <h3 className="font-semibold text-slate-900 mb-2 text-sm">Maternal Information</h3>
                      <div className="text-sm space-y-1">
                        <p><span className="text-slate-500">Pregnancy week:</span> <span className="font-medium">{selectedPassport.maternal.pregnancyWeek}</span></p>
                        <p><span className="text-slate-500">Due date:</span> <span className="font-medium">{selectedPassport.maternal.dueDate}</span></p>
                        <p className="text-slate-500 mt-1">{selectedPassport.maternal.notes}</p>
                      </div>
                    </div>
                  )}

                  {/* AI Copilot */}
                  <AICopilot passport={selectedPassport} permission={permission} activeReferrals={activeReferralsAtThisFacility} />

                  <button onClick={() => setShowCreateReferral(true)} className="cp-btn-primary w-full">
                    <Plus className="w-4 h-4" />
                    Create Referral for {selected.name}
                  </button>

                  {showCreateReferral && (
                    <CreateReferralModal
                      onClose={() => setShowCreateReferral(false)}
                      initialPatientId={selected.id}
                      lockPatient
                    />
                  )}
                </>
              ) : (
                <div className="cp-card p-8 text-center">
                  <Lock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">
                    This patient has not granted access to their health information. Only information the patient has authorized will be visible.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <EmptyState icon={<Users className="w-6 h-6" />} title="Select a patient" message="Choose a patient from the list to view their authorized health information." />
          )}
        </div>
      </div>
    </div>
  );
}

const SUMMARY_LEGAL_NOTE = 'This summary is based only on the health information you are authorized to access. It does not constitute a diagnosis or treatment recommendation.';

function outcomeToPlainText(outcome: PatientSummaryOutcome): string {
  if (outcome.kind === 'fallback') return outcome.text;

  const { data } = outcome;
  const lines: string[] = ['PATIENT CARE SUMMARY', ''];
  lines.push('Summary:', data.summary, '');

  const section = (title: string, items: string[]) => {
    if (items.length === 0) return;
    lines.push(`${title}:`);
    items.forEach((item) => lines.push(`  • ${item}`));
    lines.push('');
  };

  section('Relevant history', data.relevantHistory);
  section('Current medications', data.medications);
  section('Known allergies', data.allergies);
  section('Recent visits', data.recentVisits);
  section('Active referrals', data.activeReferrals);
  section('Important information to verify', data.itemsToVerify);
  section('Limitations', data.limitations);

  lines.push(outcome.kind === 'ai' ? outcome.disclaimer : outcome.notice);
  lines.push(SUMMARY_LEGAL_NOTE);
  return lines.join('\n');
}

function AICopilot({ passport, permission, activeReferrals }: {
  passport: HealthPassport;
  permission: AccessPermission | null | undefined;
  activeReferrals: Referral[];
}) {
  const [outcome, setOutcome] = useState<PatientSummaryOutcome | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!permission) return; // Section 2: never request AI without an existing permission.
    setLoading(true);
    setCopied(false);

    const authorizedPayload = buildAuthorizedPassportPayload(passport, permission);
    // Minimal referral context — only the four fields the summary needs,
    // never patient/facility identifiers (the request is already scoped).
    const referralContext = activeReferrals.map((r) => ({
      requiredService: r.requiredService,
      reason: r.reason,
      status: r.status,
      priority: r.priority,
    }));

    const result = await requestPatientSummary({
      authorizedPayload,
      context: { reasonForVisit: activeReferrals[0]?.reason, activeReferrals: referralContext },
      deterministicPassport: passport,
      sharedSections: permission.sharedSections,
    });

    setOutcome(result);
    setLoading(false);
  };

  const handleCopy = async () => {
    if (!outcome) return;
    try {
      await navigator.clipboard.writeText(outcomeToPlainText(outcome));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be denied by the browser — not a functional failure.
    }
  };

  return (
    <div className="cp-card p-5">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles className="w-4 h-4 text-teal-600" />
        <h3 className="font-semibold text-slate-900 text-sm">AI Copilot — Summarize Relevant Patient Information</h3>
      </div>
      <p className="text-sm text-slate-500 mb-3">Quickly understand the patient's authorized health information.</p>

      {!permission ? (
        <p className="text-sm text-slate-400">No authorized health information available.</p>
      ) : (
        <>
          <div className="flex items-center gap-2 flex-wrap">
            {!outcome && (
              <button onClick={handleGenerate} disabled={loading} className="cp-btn-secondary text-sm">
                <Sparkles className="w-3.5 h-3.5" />
                {loading ? 'Analyzing authorized records...' : 'Generate Summary'}
              </button>
            )}
            {outcome && (
              <>
                <button onClick={handleGenerate} disabled={loading} className="cp-btn-secondary text-sm">
                  <RefreshCw className="w-3.5 h-3.5" />
                  {loading ? 'Analyzing authorized records...' : 'Regenerate'}
                </button>
                {!loading && (
                  <button onClick={handleCopy} className="cp-btn-secondary text-sm">
                    {copied ? <CopyCheck className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy Summary'}
                  </button>
                )}
              </>
            )}
          </div>

          {outcome && (
            <div className="mt-4">
              <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                <p className="text-sm font-medium text-slate-900">
                  {outcome.kind === 'fallback' ? 'Deterministic summary' : 'AI-generated summary'}
                </p>
                {outcome.kind === 'ai' && <AiDisclaimerBadge />}
                {outcome.kind === 'mock' && <AiMockBadge />}
                {outcome.kind === 'fallback' && <DeterministicFallbackBadge />}
              </div>

              {outcome.kind === 'fallback' ? (
                <pre className="p-3 rounded-lg bg-slate-50 text-xs text-slate-700 whitespace-pre-wrap font-mono leading-relaxed">{outcome.text}</pre>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-slate-700">{outcome.data.summary}</p>
                  <SummarySection title="Relevant history" items={outcome.data.relevantHistory} />
                  <SummarySection title="Current medications" items={outcome.data.medications} />
                  <SummarySection title="Known allergies" items={outcome.data.allergies} />
                  <SummarySection title="Recent visits" items={outcome.data.recentVisits} />
                  <SummarySection title="Active referrals" items={outcome.data.activeReferrals} />
                  <SummarySection title="Important information to verify" items={outcome.data.itemsToVerify} />
                  {outcome.data.limitations.length > 0 && (
                    <p className="text-xs text-slate-400">Not included: {outcome.data.limitations.join(' ')}</p>
                  )}
                </div>
              )}

              <AiPrivacyFootnote />
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SummarySection({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">{title}</p>
      <ul className="space-y-1">
        {items.map((item, i) => (
          <li key={i} className="text-sm text-slate-700 flex gap-2">
            <span className="text-slate-300">•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// --- REFERRALS ---
function ReferralsView() {
  const { state, dispatch } = useApp();
  const facility = state.facilities.find((f) => f.id === state.currentFacilityId)!;
  const incoming = state.referrals.filter((r) => r.destinationFacilityId === facility.id);
  const [showCreate, setShowCreate] = useState(false);

  const updateStatus = (ref: Referral, status: Referral['status']) => {
    dispatch({ type: 'UPDATE_REFERRAL', referral: { ...ref, status } });
    // Also update the patient's care journey
    const journey = state.careJourneys.find((j) => j.patientId === ref.patientId);
    if (journey) {
      const updatedSteps = journey.steps.map((s) => {
        if (status === 'accepted' && s.label.toLowerCase().includes('referral')) {
          return { ...s, status: 'done' as const, detail: `${s.detail} — ${status}` };
        }
        if (status === 'completed' && s.label.toLowerCase().includes('appointment')) {
          return { ...s, status: 'done' as const };
        }
        return s;
      });
      // If accepted, move next step to current
      const nextIdx = updatedSteps.findIndex((s) => s.status === 'upcoming');
      if (status === 'accepted' && nextIdx >= 0) {
        updatedSteps[nextIdx] = { ...updatedSteps[nextIdx], status: 'current' as const };
      }
      dispatch({ type: 'UPDATE_CARE_JOURNEY', journey: { ...journey, steps: updatedSteps } });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Referrals</h1>
          <p className="text-slate-500 mt-1">Incoming referrals for {facility.name}</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="cp-btn-primary">
          <Plus className="w-4 h-4" />
          Create Referral
        </button>
      </div>

      {incoming.length === 0 ? (
        <EmptyState icon={<Share2 className="w-6 h-6" />} title="No incoming referrals" message="Referrals sent to your facility will appear here." />
      ) : (
        <div className="space-y-3">
          {incoming.map((r) => (
            <div key={r.id} className="cp-card p-5">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <h3 className="font-semibold text-slate-900">{r.patientName}</h3>
                  <p className="text-sm text-slate-500">{r.requiredService} — {r.reason}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <ReferralStatusBadge status={r.status} />
                  <StatusBadge status={r.priority} />
                </div>
              </div>
              <dl className="grid sm:grid-cols-2 gap-2 text-sm mb-3">
                <div><span className="text-slate-500">From: </span><span className="font-medium text-slate-900">{r.referringProvider}</span></div>
                <div><span className="text-slate-500">Date: </span><span className="font-medium text-slate-900">{r.createdAt}</span></div>
              </dl>
              {r.notes && <p className="text-sm text-slate-500 p-2 bg-slate-50 rounded mb-3">{r.notes}</p>}
              <div className="flex gap-2">
                {r.status === 'pending' && (
                  <button onClick={() => updateStatus(r, 'accepted')} className="cp-btn-primary text-sm">
                    <Check className="w-3.5 h-3.5" />
                    Accept
                  </button>
                )}
                {r.status === 'accepted' && (
                  <button onClick={() => updateStatus(r, 'completed')} className="cp-btn-primary text-sm">
                    <Check className="w-3.5 h-3.5" />
                    Mark Completed
                  </button>
                )}
                {r.status === 'completed' && <span className="text-sm text-slate-400">Completed</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && <CreateReferralModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}

const AI_DRAFT_DISCLAIMER = 'AI-generated draft — verify before sending.';

function priorityFromUrgency(urgency: ReferralDraft['urgency']): 'routine' | 'urgent' {
  return urgency === 'emergency' || urgency === 'urgent' ? 'urgent' : 'routine';
}

function CreateReferralModal({ onClose, initialPatientId, lockPatient }: {
  onClose: () => void;
  initialPatientId?: string;
  lockPatient?: boolean;
}) {
  const { state, dispatch } = useApp();
  const [patientId, setPatientId] = useState(initialPatientId ?? state.patients[0]?.id ?? '');
  const [reason, setReason] = useState('');
  const [service, setService] = useState('');
  const [facilityId, setFacilityId] = useState(state.facilities[0]?.id ?? '');
  const [priority, setPriority] = useState<'routine' | 'urgent'>('routine');
  const [notes, setNotes] = useState('');

  // Referral Drafting Assistant — a separate, additive concern. Generating
  // or regenerating a draft never touches the form fields above by
  // itself; only an explicit "Edit" click copies the draft's suggestions
  // into them, and only an explicit "Create" click (handleSubmit, below,
  // completely unchanged) ever creates a referral.
  const [draftOutcome, setDraftOutcome] = useState<ReferralDraftOutcome | null>(null);
  const [draftLoading, setDraftLoading] = useState(false);

  const permission = state.accessPermissions.find((p) => p.patientId === patientId && p.facilityId === state.currentFacilityId) ?? null;
  const passport = state.passports[patientId] ?? null;

  const handleGenerateDraft = async () => {
    if (!reason.trim()) return;
    setDraftLoading(true);
    const authorizedPayload = passport ? buildAuthorizedPassportPayload(passport, permission) : {};
    const outcome = await requestReferralDraft({
      reason,
      authorizedPayload,
      facilities: state.facilities,
      services: state.services,
    });
    setDraftOutcome(outcome);
    setDraftLoading(false);
  };

  const handleApplyDraft = () => {
    if (!draftOutcome) return;
    const { draft } = draftOutcome;
    setReason(draft.reason);
    if (draft.requestedService) {
      const svc = state.services.find((s) => s.category === draft.requestedService);
      setService(svc?.name ?? draft.requestedService);
    }
    if (draft.destinationFacilityId) {
      setFacilityId(draft.destinationFacilityId);
    }
    setPriority(priorityFromUrgency(draft.urgency));
    if (draft.supportingContext.length > 0) {
      const contextText = draft.supportingContext.map((c) => `• ${c}`).join('\n');
      setNotes((prev) => (prev.trim() ? `${prev}\n${contextText}` : contextText));
    }
  };

  const handleSubmit = () => {
    const patient = state.patients.find((p) => p.id === patientId)!;
    const facility = state.facilities.find((f) => f.id === facilityId)!;
    const ref: Referral = {
      id: `ref-${Date.now()}`,
      patientId,
      patientName: patient.name,
      referringProvider: 'Dr. Provider (Demo)',
      destinationFacilityId: facilityId,
      destinationFacilityName: facility.name,
      reason: reason || 'General consultation',
      requiredService: service || 'General Medicine',
      priority,
      notes,
      status: 'pending',
      createdAt: new Date().toISOString().split('T')[0],
    };
    dispatch({ type: 'ADD_REFERRAL', referral: ref });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose} role="presentation">
      <div
        className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-referral-title"
      >
        <h2 id="create-referral-title" className="font-semibold text-slate-900 text-lg mb-4">Create Referral</h2>
        <div className="space-y-3">
          <div>
            <label className="cp-label">Patient</label>
            <select className="cp-input" value={patientId} disabled={lockPatient} onChange={(e) => setPatientId(e.target.value)}>
              {state.patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="cp-label">Reason for referral</label>
            <textarea className="cp-input min-h-[60px]" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Patient needs an ultrasound for a 24-week antenatal scan" />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleGenerateDraft}
              disabled={!reason.trim() || draftLoading}
              className="cp-btn-secondary text-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {draftLoading ? 'Drafting referral...' : draftOutcome ? 'Regenerate' : 'Generate Draft'}
            </button>
          </div>

          {draftOutcome && !draftLoading && (
            <ReferralDraftCard outcome={draftOutcome} services={state.services} onEdit={handleApplyDraft} />
          )}

          <div>
            <label className="cp-label">Required service</label>
            <input className="cp-input" value={service} onChange={(e) => setService(e.target.value)} placeholder="e.g. Ultrasound" />
          </div>
          <div>
            <label className="cp-label">Destination facility</label>
            <select className="cp-input" value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
              {state.facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div>
            <label className="cp-label">Priority</label>
            <select className="cp-input" value={priority} onChange={(e) => setPriority(e.target.value as 'routine' | 'urgent')}>
              <option value="routine">Routine</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label className="cp-label">Notes</label>
            <textarea className="cp-input min-h-[60px]" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional notes..." />
          </div>
        </div>
        <div className="flex gap-2 mt-5">
          <button onClick={handleSubmit} className="cp-btn-primary flex-1">Create Referral</button>
          <button onClick={onClose} className="cp-btn-secondary">Cancel</button>
        </div>
      </div>
    </div>
  );
}

function ReferralDraftCard({ outcome, services, onEdit }: {
  outcome: ReferralDraftOutcome;
  services: { category: string; name: string }[];
  onEdit: () => void;
}) {
  const { draft, kind } = outcome;
  const serviceLabel = (category: string) => services.find((s) => s.category === category)?.name ?? category;

  return (
    <div className="cp-card p-4 bg-slate-50">
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <p className="text-sm font-semibold text-slate-900">AI Referral Draft</p>
        {kind === 'ai' && <AiStatusNote kind="ai" text={AI_DRAFT_DISCLAIMER} />}
        {kind === 'mock' && <AiStatusNote kind="mock" text="Demo AI mode — no real AI model was called." />}
        {kind === 'fallback' && <AiStatusNote kind="fallback" text="Deterministic draft — AI unavailable" />}
      </div>

      <dl className="text-sm space-y-1.5">
        <div><dt className="text-slate-500 inline">Reason: </dt><dd className="inline text-slate-800">{draft.reason}</dd></div>
        <div><dt className="text-slate-500 inline">Requested service: </dt><dd className="inline text-slate-800">{draft.requestedService ? serviceLabel(draft.requestedService) : 'Not determined'}</dd></div>
        <div>
          <dt className="text-slate-500 inline">Suggested destination: </dt>
          <dd className="inline text-slate-800">{draft.destinationFacilityName ?? 'No confident match'}</dd>
        </div>
        <div><dt className="text-slate-500 inline">Urgency: </dt><dd className="inline"><StatusBadge status={draft.urgency} /></dd></div>
      </dl>

      {draft.supportingContext.length > 0 && (
        <div className="mt-2">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Supporting context</p>
          <ul className="space-y-0.5">
            {draft.supportingContext.map((c, i) => (
              <li key={i} className="text-sm text-slate-700 flex gap-2"><span className="text-slate-300">•</span><span>{c}</span></li>
            ))}
          </ul>
        </div>
      )}

      {draft.unresolvedService && (
        <p className="text-xs text-slate-400 mt-2">Not recognized as a specific service: {draft.unresolvedService}</p>
      )}
      {draft.rejectedDestinationNote && (
        <p className="text-xs text-amber-600 mt-2">{draft.rejectedDestinationNote}</p>
      )}
      {draft.clarificationNeeded && draft.clarificationQuestion && (
        <p className="text-xs text-slate-500 mt-2">To refine this further: {draft.clarificationQuestion}</p>
      )}

      <p className="text-xs text-slate-400 mt-3">Verify before sending — this draft does not create a referral by itself.</p>

      <button onClick={onEdit} className="cp-btn-secondary text-sm mt-3">
        Edit
      </button>
      <p className="text-xs text-slate-400 mt-1">Copies these suggestions into the fields below so you can adjust them before creating the referral.</p>
    </div>
  );
}

// --- DEPARTMENTS ---
function DepartmentsView() {
  const { state, dispatch } = useApp();
  const facility = state.facilities.find((f) => f.id === state.currentFacilityId)!;

  const updateAvailability = (deptId: string, availability: ServiceAvailability) => {
    const updated: Facility = {
      ...facility,
      departments: facility.departments.map((d) => d.id === deptId ? { ...d, availability } : d),
    };
    dispatch({ type: 'UPDATE_FACILITY', facility: updated });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Departments</h1>
        <p className="text-slate-500 mt-1">Manage departments and their availability. Changes are reflected in patient navigation.</p>
        <div className="mt-2"><DemoDataBadge /></div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {facility.departments.map((d) => (
          <div key={d.id} className="cp-card p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-semibold text-slate-900">{d.name}</h3>
                <p className="text-sm text-slate-500">{d.building} • Floor {d.floor} • Room {d.room}</p>
              </div>
              <StatusBadge status={d.availability} />
            </div>
            {d.serviceIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {d.serviceIds.map((sid) => {
                  const svc = state.services.find((s) => s.id === sid);
                  return svc ? <span key={sid} className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded">{svc.name}</span> : null;
                })}
              </div>
            )}
            <div className="flex gap-2">
              <button onClick={() => updateAvailability(d.id, 'available')} className={`text-xs px-2.5 py-1 rounded-md ${d.availability === 'available' ? 'bg-emerald-100 text-emerald-700 font-medium' : 'bg-slate-50 text-slate-500'}`}>Available</button>
              <button onClick={() => updateAvailability(d.id, 'limited')} className={`text-xs px-2.5 py-1 rounded-md ${d.availability === 'limited' ? 'bg-amber-100 text-amber-700 font-medium' : 'bg-slate-50 text-slate-500'}`}>Limited</button>
              <button onClick={() => updateAvailability(d.id, 'unavailable')} className={`text-xs px-2.5 py-1 rounded-md ${d.availability === 'unavailable' ? 'bg-red-100 text-red-700 font-medium' : 'bg-slate-50 text-slate-500'}`}>Unavailable</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- SERVICES ---
function ServicesView() {
  const { state, dispatch } = useApp();
  const facility = state.facilities.find((f) => f.id === state.currentFacilityId)!;
  const facilityServices = state.services.filter((s) => facility.serviceIds.includes(s.id));
  const otherServices = state.services.filter((s) => !facility.serviceIds.includes(s.id));

  const toggleService = (serviceId: string, add: boolean) => {
    const updated: Facility = {
      ...facility,
      serviceIds: add ? [...facility.serviceIds, serviceId] : facility.serviceIds.filter((id) => id !== serviceId),
    };
    dispatch({ type: 'UPDATE_FACILITY', facility: updated });
  };

  const updateAvailability = (service: ServiceItem, availability: ServiceAvailability) => {
    dispatch({ type: 'UPDATE_SERVICE', service: { ...service, availability } });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Services</h1>
        <p className="text-slate-500 mt-1">Manage which services your facility offers. Changes affect patient care navigation.</p>
        <div className="mt-2"><DemoDataBadge /></div>
      </div>

      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Offered Services</h2>
        <div className="space-y-2">
          {facilityServices.map((s) => (
            <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
              <div>
                <p className="text-sm font-medium text-slate-900">{s.name}</p>
                <p className="text-xs text-slate-500">{s.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <select className="text-xs cp-input py-1 w-auto" value={s.availability} onChange={(e) => updateAvailability(s, e.target.value as ServiceAvailability)}>
                  <option value="available">Available</option>
                  <option value="limited">Limited</option>
                  <option value="unavailable">Unavailable</option>
                </select>
                <button onClick={() => toggleService(s.id, false)} className="text-xs text-red-600 hover:text-red-700">Remove</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {otherServices.length > 0 && (
        <div className="cp-card p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Available to Add</h2>
          <div className="grid sm:grid-cols-2 gap-2">
            {otherServices.map((s) => (
              <button key={s.id} onClick={() => toggleService(s.id, true)} className="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-left">
                <div>
                  <p className="text-sm font-medium text-slate-900">{s.name}</p>
                  <p className="text-xs text-slate-500">{s.description}</p>
                </div>
                <Plus className="w-4 h-4 text-teal-600" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// --- FACILITY MAP ---
function FacilityMapView() {
  const { state } = useApp();
  const facility = state.facilities.find((f) => f.id === state.currentFacilityId)!;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Facility Map</h1>
        <p className="text-slate-500 mt-1">Visual map of facility locations and navigation points.</p>
        <div className="mt-2"><DemoDataBadge /></div>
      </div>

      {/* Simple visual map */}
      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Indoor Map — {facility.name}</h2>
        <div className="relative bg-slate-50 rounded-xl p-6 min-h-[400px] overflow-x-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 min-w-[500px]">
            {facility.locations.map((loc, i) => (
              <div key={loc.id} className={`p-4 rounded-xl border-2 ${i === 0 ? 'border-teal-500 bg-teal-50' : 'border-slate-200 bg-white'}`}>
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                    {i + 1}
                  </div>
                  <Map className="w-4 h-4 text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-900">{loc.name}</p>
                <p className="text-xs text-slate-500 mt-1">{loc.building}</p>
                <p className="text-xs text-slate-500">Floor {loc.floor} • Room {loc.room}</p>
              </div>
            ))}
          </div>
          {/* Connecting lines indicator */}
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <div className="w-6 h-0.5 bg-slate-300" />
            <span>Navigation path flows from entrance to destination</span>
          </div>
        </div>
      </div>

      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">All Departments</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {facility.departments.map((d) => (
            <div key={d.id} className="p-3 rounded-lg border border-slate-200">
              <p className="text-sm font-medium text-slate-900">{d.name}</p>
              <p className="text-xs text-slate-500">{d.building} • Floor {d.floor} • Room {d.room}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// --- APPOINTMENTS ---
function AppointmentsView() {
  const { state, dispatch } = useApp();
  const facility = state.facilities.find((f) => f.id === state.currentFacilityId)!;
  const appts = state.appointments.filter((a) => a.facilityId === facility.id);

  const updateStatus = (appt: Appointment, status: Appointment['status']) => {
    dispatch({ type: 'UPDATE_APPOINTMENT', appointment: { ...appt, status } });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Appointments</h1>
        <p className="text-slate-500 mt-1">Manage appointments for {facility.name}.</p>
      </div>

      {appts.length === 0 ? (
        <EmptyState icon={<CalendarClock className="w-6 h-6" />} title="No appointments" message="Appointments will appear here once patients request them." />
      ) : (
        <div className="space-y-3">
          {appts.map((a) => (
            <div key={a.id} className="cp-card p-5">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <h3 className="font-semibold text-slate-900">{a.patientName}</h3>
                  <p className="text-sm text-slate-500">{a.date} at {a.time} — {a.department}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{a.reason} • {a.provider}</p>
                </div>
                <AppointmentStatusBadge status={a.status} />
              </div>
              <div className="flex gap-2">
                {a.status === 'pending' && (
                  <button onClick={() => updateStatus(a, 'confirmed')} className="cp-btn-primary text-sm">Confirm</button>
                )}
                {a.status === 'confirmed' && (
                  <button onClick={() => updateStatus(a, 'completed')} className="cp-btn-primary text-sm">Mark Completed</button>
                )}
                {(a.status === 'pending' || a.status === 'confirmed') && (
                  <button onClick={() => updateStatus(a, 'cancelled')} className="cp-btn-secondary text-sm">Cancel</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- PATIENT FLOW ---
function PatientFlowView() {
  const { state, dispatch } = useApp();
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState(0);

  const updateFlow = (dept: string, count: number) => {
    dispatch({ type: 'UPDATE_PATIENT_FLOW', flow: state.patientFlow.map((p) => p.department === dept ? { ...p, count } : p) });
    setEditing(null);
  };

  const max = Math.max(...state.patientFlow.map((p) => p.count));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Patient Flow</h1>
        <p className="text-slate-500 mt-1">Current patient distribution across departments.</p>
        <div className="mt-2"><DemoDataBadge /></div>
      </div>

      <div className="cp-card p-5">
        <div className="space-y-3">
          {state.patientFlow.map((p) => (
            <div key={p.department} className="flex items-center gap-3">
              <span className="text-sm text-slate-600 w-36 truncate">{p.department}</span>
              <div className="flex-1 bg-slate-100 rounded-full h-8 overflow-hidden">
                <div className="bg-teal-500 h-full rounded-full flex items-center justify-end px-2 transition-all" style={{ width: `${(p.count / max) * 100}%` }}>
                  <span className="text-xs text-white font-medium">{p.count}</span>
                </div>
              </div>
              <button onClick={() => { setEditing(p.department); setValue(p.count); }} className="text-xs text-teal-600 font-medium">Edit</button>
            </div>
          ))}
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setEditing(null)} role="presentation">
          <div
            className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="update-flow-title"
          >
            <h2 id="update-flow-title" className="font-semibold text-slate-900 mb-3">Update {editing}</h2>
            <label className="cp-label" htmlFor="update-flow-count">Patient count</label>
            <input id="update-flow-count" type="number" min={0} className="cp-input" value={value} onChange={(e) => setValue(Number(e.target.value))} />
            <div className="flex gap-2 mt-4">
              <button onClick={() => updateFlow(editing, value)} className="cp-btn-primary flex-1">Update</button>
              <button onClick={() => setEditing(null)} className="cp-btn-secondary">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- HEALTH INFO ---
function HealthInfoView() {
  const { state } = useApp();
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  const patient = state.patients.find((p) => p.id === selectedPatientId);
  const passport = patient ? state.passports[patient.id] : null;
  const permission = patient ? state.accessPermissions.find((p) => p.patientId === patient.id && p.facilityId === state.currentFacilityId) : null;
  const journeys = patient ? state.careJourneys.filter((j) => j.patientId === patient.id) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Health Information</h1>
        <p className="text-slate-500 mt-1">View authorized patient health records and care journeys.</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="space-y-2">
          {state.patients.map((p) => (
            <button key={p.id} onClick={() => setSelectedPatientId(p.id)} className={`w-full text-left p-3 rounded-lg border ${selectedPatientId === p.id ? 'border-teal-400 bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
              <p className="text-sm font-medium text-slate-900">{p.name}</p>
              <p className="text-xs text-slate-500">{p.gender}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2">
          {patient && passport ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h2 className="font-semibold text-slate-900">{patient.name}'s Care Journey</h2>
                {permission ? <span className="text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Access granted</span> : <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">No access</span>}
              </div>
              {journeys.map((j) => (
                <div key={j.id} className="cp-card p-5">
                  <h3 className="font-medium text-slate-900 mb-3 text-sm">{j.title}</h3>
                  <CareJourneyTimeline steps={j.steps} />
                  {/* Only offered when this provider actually holds a
                      permission for this patient — never bypasses Phase 0
                      authorization even though the timeline above (a
                      pre-existing behavior, unchanged here) does not
                      itself gate on it. */}
                  {permission && <ProviderJourneySummary journey={j} />}
                </div>
              ))}
              {journeys.length === 0 && <p className="text-sm text-slate-400">No care journeys.</p>}
            </div>
          ) : (
            <EmptyState icon={<FileText className="w-6 h-6" />} title="Select a patient" message="Choose a patient to view their care journey." />
          )}
        </div>
      </div>
    </div>
  );
}

function ProviderJourneySummary({ journey }: { journey: CareJourney }) {
  const [outcome, setOutcome] = useState<CareJourneyAssistOutcome | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSummarize = async () => {
    setLoading(true);
    const result = await explainCareJourney(journey);
    setOutcome(result);
    setLoading(false);
  };

  return (
    <div className="mt-3 pt-3 border-t border-slate-100">
      <button onClick={handleSummarize} disabled={loading} className="cp-btn-secondary text-sm">
        <Sparkles className="w-3.5 h-3.5" />
        {loading ? 'Summarizing...' : 'Journey Summary'}
      </button>

      {outcome && !loading && (
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <p className="text-sm font-medium text-slate-900">Journey Summary</p>
            {outcome.kind === 'ai' && <AiStatusNote kind="ai" text="AI-assisted explanation — based only on your recorded care journey." />}
            {outcome.kind === 'mock' && <AiStatusNote kind="mock" text="Demo AI mode — no real AI model was called." />}
            {outcome.kind === 'fallback' && <AiStatusNote kind="fallback" text="Deterministic journey summary — AI unavailable" />}
          </div>
          <p className="text-sm text-slate-700 mb-2">{outcome.result.summary}</p>
          <dl className="grid sm:grid-cols-2 gap-2 text-sm">
            <div><dt className="text-slate-500 inline">Current stage: </dt><dd className="inline text-slate-800">{outcome.result.currentStep?.label ?? 'None recorded'}</dd></div>
            <div><dt className="text-slate-500 inline">Next recorded action: </dt><dd className="inline text-slate-800">{outcome.result.nextKnownAction?.label ?? 'None recorded'}</dd></div>
          </dl>
        </div>
      )}
    </div>
  );
}

// --- STAFF ---
function StaffView() {
  const { state } = useApp();
  const facilityStaff = state.staff.filter((s) => s.facilityId === state.currentFacilityId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Staff</h1>
        <p className="text-slate-500 mt-1">Healthcare workers at this facility.</p>
        <div className="mt-2"><DemoDataBadge /></div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {facilityStaff.map((s) => (
          <div key={s.id} className="cp-card p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-semibold">
                {s.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">{s.name}</p>
                <p className="text-xs text-slate-500">{s.role}</p>
                <p className="text-xs text-slate-400">{s.department}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- SETTINGS ---
function SettingsView({ onSwitchRole }: { onSwitchRole: () => void }) {
  const { state, dispatch } = useApp();
  const facility = state.facilities.find((f) => f.id === state.currentFacilityId)!;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Settings</h1>

      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Facility Profile</h2>
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          <div><span className="text-slate-500">Name:</span> <span className="font-medium text-slate-900">{facility.name}</span></div>
          <div><span className="text-slate-500">Type:</span> <span className="font-medium text-slate-900 capitalize">{facility.type.replace('-', ' ')}</span></div>
          <div><span className="text-slate-500">Address:</span> <span className="font-medium text-slate-900">{facility.address}</span></div>
          <div><span className="text-slate-500">Contact:</span> <span className="font-medium text-slate-900">{facility.contact}</span></div>
          <div><span className="text-slate-500">Hours:</span> <span className="font-medium text-slate-900">{facility.hours}</span></div>
        </div>
      </div>

      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Demo Facility</h2>
        <p className="text-sm text-slate-500 mb-3">Switch between demo facilities to see different data.</p>
        <div className="space-y-2">
          {state.facilities.map((f) => (
            <button
              key={f.id}
              onClick={() => dispatch({ type: 'SET_FACILITY', facilityId: f.id })}
              className={`w-full text-left p-3 rounded-lg border ${state.currentFacilityId === f.id ? 'border-teal-400 bg-teal-50' : 'border-slate-200 hover:bg-slate-50'}`}
            >
              <p className="text-sm font-medium text-slate-900">{f.name}</p>
              <p className="text-xs text-slate-500">{f.address}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="cp-card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Switch Role</h2>
        <button onClick={onSwitchRole} className="cp-btn-secondary">
          <LogOut className="w-4 h-4" />
          Switch Role
        </button>
      </div>

      <div className="cp-card p-5">
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="w-4 h-4 text-amber-600" />
          <h2 className="font-semibold text-slate-900">Reset Demo Data</h2>
        </div>
        <p className="text-sm text-slate-500 mb-3">Restore the original demo data. This will clear any changes you've made.</p>
        <button onClick={() => { dispatch({ type: 'RESET' }); }} className="cp-btn-danger text-sm">
          Reset to Default Demo Data
        </button>
      </div>
    </div>
  );
}
