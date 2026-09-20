import { useState } from 'react';
import { HeartPulse, User, Stethoscope, Building2, ArrowRight, ShieldCheck } from 'lucide-react';
import type { Role } from '@/types';

interface RoleSelectionProps {
  onSelectRole: (role: Role) => void;
}

export function RoleSelection({ onSelectRole }: RoleSelectionProps) {
  const [hovered, setHovered] = useState<Role | null>(null);

  const roles: { role: Role; title: string; desc: string; icon: React.ReactNode; accent: string }[] = [
    {
      role: 'patient',
      title: 'Continue as Patient',
      desc: 'Find care, navigate facilities, and carry your health passport with you.',
      icon: <User className="w-6 h-6" />,
      accent: 'teal',
    },
    {
      role: 'provider',
      title: 'Continue as Healthcare Worker',
      desc: 'Access authorized patient information, manage referrals, and coordinate care.',
      icon: <Stethoscope className="w-6 h-6" />,
      accent: 'blue',
    },
    {
      role: 'admin',
      title: 'Continue as Hospital Administrator',
      desc: 'Manage facility services, departments, patient flow, and navigation.',
      icon: <Building2 className="w-6 h-6" />,
      accent: 'slate',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 via-white to-white flex flex-col">
      {/* Header */}
      <header className="px-6 py-5 flex items-center justify-between max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-teal-600 flex items-center justify-center">
            <HeartPulse className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl text-slate-900 tracking-tight">CarePath</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4" />
          <span>Patient-owned. Consent-driven.</span>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-4xl mx-auto w-full">
        <div className="text-center mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight">
            Find the right care.<br />
            Reach the right place.<br />
            <span className="text-teal-600">Carry your health with you.</span>
          </h1>
          <p className="mt-4 text-slate-600 max-w-xl mx-auto">
            CarePath connects patients, healthcare workers, and healthcare facilities in one continuous care journey.
          </p>
        </div>

        {/* Role cards */}
        <div className="grid sm:grid-cols-3 gap-4 w-full max-w-3xl">
          {roles.map((r) => (
            <button
              key={r.role}
              onClick={() => onSelectRole(r.role)}
              onMouseEnter={() => setHovered(r.role)}
              onMouseLeave={() => setHovered(null)}
              className={`cp-card p-6 text-left transition-all hover:shadow-md hover:-translate-y-0.5 ${
                hovered === r.role ? 'border-teal-400 ring-1 ring-teal-200' : ''
              }`}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
                r.accent === 'teal' ? 'bg-teal-50 text-teal-600' :
                r.accent === 'blue' ? 'bg-blue-50 text-blue-600' :
                'bg-slate-100 text-slate-600'
              }`}>
                {r.icon}
              </div>
              <h3 className="font-semibold text-slate-900">{r.title}</h3>
              <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{r.desc}</p>
              <div className="mt-4 flex items-center gap-1 text-sm font-medium text-teal-600">
                Enter <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          ))}
        </div>

        <p className="mt-8 text-xs text-slate-400 text-center max-w-md">
          This is a hackathon prototype. Demo data is fictional and clearly labeled. CarePath does not provide medical diagnoses.
        </p>
      </main>

      <footer className="py-6 text-center text-xs text-slate-400">
        CarePath — Connected healthcare infrastructure
      </footer>
    </div>
  );
}
