import { MapPin, ChevronDown, ChevronRight, Navigation as NavIcon } from 'lucide-react';
import type { NavigationStep, Department } from '@/types';

export function NavigationRoute({ steps, destination }: { steps: NavigationStep[]; destination?: string }) {
  return (
    <div className="cp-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <NavIcon className="w-5 h-5 text-teal-600" />
        <h3 className="font-semibold text-slate-900">Your Route</h3>
      </div>

      {destination && (
        <div className="mb-4 p-3 rounded-lg bg-teal-50 border border-teal-200">
          <p className="text-xs text-teal-600 font-medium uppercase tracking-wide">Your Destination</p>
          <p className="text-sm font-semibold text-teal-900 mt-0.5">{destination}</p>
        </div>
      )}

      <div className="relative">
        {steps.map((step, i) => (
          <div key={step.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                i === steps.length - 1 ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {i + 1}
              </div>
              {i < steps.length - 1 && <div className="w-0.5 flex-1 bg-slate-200 my-1" style={{ minHeight: '32px' }} />}
            </div>
            <div className="pb-6 flex-1">
              <p className="text-sm font-medium text-slate-900">{step.label}</p>
              <p className="text-sm text-slate-500 mt-0.5">{step.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DepartmentLocation({ department }: { department: Department }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50">
      <MapPin className="w-4 h-4 text-teal-600 mt-0.5" />
      <div className="text-sm">
        <p className="font-medium text-slate-900">{department.name}</p>
        <p className="text-slate-500">
          {department.building} • Floor {department.floor} • Room {department.room}
        </p>
      </div>
    </div>
  );
}

export function CareIntentCard({ intent, requiredService, urgency, warning }: {
  intent: string;
  requiredService: string;
  urgency: 'routine' | 'urgent';
  warning?: string;
}) {
  return (
    <div className="cp-card p-5">
      <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Care Intent</p>
      <h3 className="font-semibold text-slate-900 text-lg">{intent}</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-teal-50 text-teal-700 text-xs font-medium">
          {requiredService}
        </span>
        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium ${
          urgency === 'urgent' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'
        }`}>
          {urgency === 'urgent' ? 'Urgent' : 'Routine'}
        </span>
      </div>
      {warning && (
        <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200">
          <p className="text-sm text-amber-800">{warning}</p>
        </div>
      )}
    </div>
  );
}

export function CareJourneyTimeline({ steps }: { steps: { id: string; label: string; status: string; date?: string; detail?: string }[] }) {
  return (
    <div className="relative">
      {steps.map((step, i) => (
        <div key={step.id} className="flex gap-4">
          <div className="flex flex-col items-center">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
              step.status === 'done' ? 'bg-emerald-500 text-white' :
              step.status === 'current' ? 'bg-teal-600 text-white ring-4 ring-teal-100' :
              'bg-white border-2 border-slate-200 text-slate-300'
            }`}>
              {step.status === 'done' ? <ChevronDown className="w-4 h-4" /> :
               step.status === 'current' ? <ChevronRight className="w-4 h-4" /> :
               <span className="w-2 h-2 rounded-full bg-slate-300" />}
            </div>
            {i < steps.length - 1 && (
              <div className={`w-0.5 flex-1 my-1 ${step.status === 'done' ? 'bg-emerald-300' : 'bg-slate-200'}`} style={{ minHeight: '28px' }} />
            )}
          </div>
          <div className="pb-6 flex-1">
            <p className={`text-sm font-medium ${step.status === 'upcoming' ? 'text-slate-400' : 'text-slate-900'}`}>
              {step.label}
            </p>
            {step.date && <p className="text-xs text-slate-400 mt-0.5">{step.date}</p>}
            {step.detail && <p className="text-sm text-slate-500 mt-1">{step.detail}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function MetricCard({ label, value, icon, accent }: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  accent?: 'teal' | 'amber' | 'blue' | 'emerald' | 'red';
}) {
  const colors = {
    teal: 'bg-teal-50 text-teal-600',
    amber: 'bg-amber-50 text-amber-600',
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <div className="cp-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colors[accent ?? 'teal']}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, message, action }: {
  icon: React.ReactNode;
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="cp-card p-8 text-center">
      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
        {icon}
      </div>
      <h3 className="font-semibold text-slate-700">{title}</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function DemoDataBadge() {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200">
      Prototype Data
    </span>
  );
}
