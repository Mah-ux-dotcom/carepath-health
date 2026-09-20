import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react';
import type {
  AppState, Role, Referral, Appointment, CareJourney, CareRequest,
  AccessPermission, Facility, ServiceItem, PatientFlowEntry, StaffMember,
} from '@/types';
import { initialState } from '@/data/mockData';

type Action =
  | { type: 'SET_ROLE'; role: Role | null }
  | { type: 'SET_PATIENT'; patientId: string }
  | { type: 'SET_FACILITY'; facilityId: string }
  | { type: 'ADD_REFERRAL'; referral: Referral }
  | { type: 'UPDATE_REFERRAL'; referral: Referral }
  | { type: 'ADD_APPOINTMENT'; appointment: Appointment }
  | { type: 'UPDATE_APPOINTMENT'; appointment: Appointment }
  | { type: 'UPDATE_CARE_JOURNEY'; journey: CareJourney }
  | { type: 'ADD_CARE_REQUEST'; request: CareRequest }
  | { type: 'ADD_PERMISSION'; permission: AccessPermission }
  | { type: 'UPDATE_FACILITY'; facility: Facility }
  | { type: 'UPDATE_SERVICE'; service: ServiceItem }
  | { type: 'UPDATE_PATIENT_FLOW'; flow: PatientFlowEntry[] }
  | { type: 'ADD_STAFF'; staff: StaffMember }
  | { type: 'RESET' };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_ROLE':
      return { ...state, role: action.role };
    case 'SET_PATIENT':
      return { ...state, currentPatientId: action.patientId };
    case 'SET_FACILITY':
      return { ...state, currentFacilityId: action.facilityId };
    case 'ADD_REFERRAL':
      return { ...state, referrals: [action.referral, ...state.referrals] };
    case 'UPDATE_REFERRAL':
      return { ...state, referrals: state.referrals.map((r) => r.id === action.referral.id ? action.referral : r) };
    case 'ADD_APPOINTMENT':
      return { ...state, appointments: [action.appointment, ...state.appointments] };
    case 'UPDATE_APPOINTMENT':
      return { ...state, appointments: state.appointments.map((a) => a.id === action.appointment.id ? action.appointment : a) };
    case 'UPDATE_CARE_JOURNEY':
      return { ...state, careJourneys: state.careJourneys.map((j) => j.id === action.journey.id ? action.journey : j) };
    case 'ADD_CARE_REQUEST':
      return { ...state, careRequests: [action.request, ...state.careRequests] };
    case 'ADD_PERMISSION':
      return {
        ...state,
        accessPermissions: [
          ...state.accessPermissions.filter((p) => !(p.patientId === action.permission.patientId && p.facilityId === action.permission.facilityId)),
          action.permission,
        ],
      };
    case 'UPDATE_FACILITY':
      return { ...state, facilities: state.facilities.map((f) => f.id === action.facility.id ? action.facility : f) };
    case 'UPDATE_SERVICE':
      return { ...state, services: state.services.map((s) => s.id === action.service.id ? action.service : s) };
    case 'UPDATE_PATIENT_FLOW':
      return { ...state, patientFlow: action.flow };
    case 'ADD_STAFF':
      return { ...state, staff: [...state.staff, action.staff] };
    case 'RESET':
      return { ...initialState };
    default:
      return state;
  }
}

const STORAGE_KEY = 'carepath-state-v1';

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Merge with initial to ensure new fields exist
      return { ...initialState, ...parsed, role: parsed.role ?? null };
    }
  } catch {
    // ignore
  }
  return initialState;
}

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
