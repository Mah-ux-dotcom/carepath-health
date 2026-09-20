import { useState } from 'react';
import { AppProvider, useApp } from '@/context/AppContext';
import { RoleSelection } from '@/components/RoleSelection';
import { PatientApp } from '@/views/PatientViews';
import { ProviderApp } from '@/views/ProviderViews';
import type { Role, PatientPage, ProviderPage, Facility } from '@/types';

function AppContent() {
  const { state, dispatch } = useApp();
  const [patientPage, setPatientPage] = useState<PatientPage>('home');
  const [providerPage, setProviderPage] = useState<ProviderPage>('overview');
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);

  const handleSelectRole = (role: Role) => {
    dispatch({ type: 'SET_ROLE', role });
  };

  const handleSwitchRole = () => {
    dispatch({ type: 'SET_ROLE', role: null });
    setPatientPage('home');
    setProviderPage('overview');
  };

  if (!state.role) {
    return <RoleSelection onSelectRole={handleSelectRole} />;
  }

  if (state.role === 'patient') {
    return (
      <PatientApp
        page={patientPage}
        setPage={setPatientPage}
        onSwitchRole={handleSwitchRole}
        selectedFacility={selectedFacility}
        setSelectedFacility={setSelectedFacility}
      />
    );
  }

  return (
    <ProviderApp
      page={providerPage}
      setPage={setProviderPage}
      onSwitchRole={handleSwitchRole}
      isAdmin={state.role === 'admin'}
    />
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
