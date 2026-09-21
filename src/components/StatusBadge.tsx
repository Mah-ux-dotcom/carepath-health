import type { ServiceAvailability, ReferralStatus, AppointmentStatus, Severity, CareJourneyStatus } from '@/types';

const styles: Record<string, { bg: string; text: string; label: string }> = {
  available: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Available' },
  limited: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Limited' },
  unavailable: { bg: 'bg-red-50', text: 'text-red-700', label: 'Unavailable' },
  pending: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Pending' },
  accepted: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'Accepted' },
  confirmed: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Confirmed' },
  completed: { bg: 'bg-slate-100', text: 'text-slate-600', label: 'Completed' },
  cancelled: { bg: 'bg-red-50', text: 'text-red-700', label: 'Cancelled' },
  active: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Active' },
  discontinued: { bg: 'bg-slate-100', text: 'text-slate-500', label: 'Discontinued' },
  done: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Completed' },
  current: { bg: 'bg-teal-50', text: 'text-teal-700', label: 'In Progress' },
  upcoming: { bg: 'bg-slate-100', text: 'text-slate-500', label: 'Upcoming' },
  routine: { bg: 'bg-slate-100', text: 'text-slate-600', label: 'Routine' },
  urgent: { bg: 'bg-red-50', text: 'text-red-700', label: 'Urgent' },
  soon: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Soon' },
  emergency: { bg: 'bg-red-100', text: 'text-red-800', label: 'Emergency' },
  unknown: { bg: 'bg-slate-100', text: 'text-slate-500', label: 'Unclear' },
  mild: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Mild' },
  moderate: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Moderate' },
  severe: { bg: 'bg-red-50', text: 'text-red-700', label: 'Severe' },
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const s = styles[status] ?? { bg: 'bg-slate-100', text: 'text-slate-600', label: label ?? status };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>
      {label ?? s.label}
    </span>
  );
}

export function AvailabilityDot({ availability }: { availability: ServiceAvailability }) {
  const color = availability === 'available' ? 'bg-emerald-500' : availability === 'limited' ? 'bg-amber-500' : 'bg-red-500';
  return <span className={`inline-block w-2 h-2 rounded-full ${color}`} />;
}

export function ReferralStatusBadge({ status }: { status: ReferralStatus }) {
  return <StatusBadge status={status} />;
}

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  return <StatusBadge status={status} />;
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <StatusBadge status={severity} />;
}

export function JourneyStatusBadge({ status }: { status: CareJourneyStatus }) {
  return <StatusBadge status={status} />;
}
