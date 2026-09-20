import { Check, X, MapPin, Clock, Building2 } from 'lucide-react';
import type { Facility, ServiceItem } from '@/types';
import { AvailabilityDot } from './StatusBadge';

interface FacilityCardProps {
  facility: Facility;
  services: ServiceItem[];
  onSelect?: (facility: Facility) => void;
  selected?: boolean;
  requiredServiceId?: string;
}

export function FacilityCard({ facility, services, onSelect, selected, requiredServiceId }: FacilityCardProps) {
  const facilityServices = services.filter((s) => facility.serviceIds.includes(s.id));
  const hasRequiredService = requiredServiceId ? facility.serviceIds.includes(requiredServiceId) : true;

  return (
    <button
      onClick={() => onSelect?.(facility)}
      className={`cp-card-hover text-left p-5 w-full ${selected ? 'ring-2 ring-teal-500 border-teal-400' : ''}`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="font-semibold text-slate-900 text-base">{facility.name}</h3>
          <div className="flex items-center gap-1.5 text-sm text-slate-500 mt-1">
            <MapPin className="w-3.5 h-3.5" />
            <span>{facility.address}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-sm font-semibold text-teal-700">{facility.distanceKm} km</span>
          <span className="text-xs text-slate-400 capitalize">{facility.type.replace('-', ' ')}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {facilityServices.slice(0, 6).map((s) => {
          const offers = facility.serviceIds.includes(s.id);
          const isReq = s.id === requiredServiceId;
          return (
            <span
              key={s.id}
              className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md ${
                isReq ? 'bg-teal-50 text-teal-700 font-medium' : 'bg-slate-50 text-slate-600'
              }`}
            >
              {offers ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-red-500" />}
              {s.name}
            </span>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
        <span className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          {facility.hours}
        </span>
        <span className="flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" />
          {facility.departments.length} departments
        </span>
        {facility.isDemo && (
          <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-xs font-medium">Demo Facility</span>
        )}
      </div>

      {requiredServiceId && !hasRequiredService && (
        <p className="text-xs text-red-600 mt-2">This facility does not offer the required service.</p>
      )}
    </button>
  );
}

export function FacilityServiceList({ facility, services }: { facility: Facility; services: ServiceItem[] }) {
  const facilityServices = services.filter((s) => facility.serviceIds.includes(s.id));
  return (
    <div className="space-y-2">
      {facilityServices.map((s) => (
        <div key={s.id} className="flex items-center justify-between py-1.5">
          <div className="flex items-center gap-2">
            <AvailabilityDot availability={s.availability} />
            <span className="text-sm text-slate-700">{s.name}</span>
          </div>
          <span className={`text-xs ${s.availability === 'available' ? 'text-emerald-600' : s.availability === 'limited' ? 'text-amber-600' : 'text-red-600'}`}>
            {s.availability}
          </span>
        </div>
      ))}
    </div>
  );
}
