import React from 'react';
import { SecurityProvider, useSecurity } from './context/SecurityContext.jsx';
import { SecuritySimulatorBar } from './components/layout/SecuritySimulatorBar.jsx';
import { Sidebar } from './components/layout/Sidebar.jsx';
import { Header } from './components/layout/Header.jsx';
import { AccessDeniedOverlay } from './components/layout/AccessDeniedOverlay.jsx';
import { CounsellorWorkspace } from './components/counsellor/CounsellorWorkspace.jsx';
import { TeamLeadView } from './components/teamlead/TeamLeadView.jsx';
import { ManagerView } from './components/manager/ManagerView.jsx';
import { StudentSimulatorDrawer } from './components/simulator/StudentSimulatorDrawer.jsx';
import { ToastContainer } from './components/shared/ToastContainer.jsx';

function EduCrmShell() {
  const { role } = useSecurity();

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F8FAFC]">
      <SecuritySimulatorBar />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar />
        <div className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden">
          <Header />
          {role === 'counsellor' && <CounsellorWorkspace />}
          {role === 'team_lead' && <TeamLeadView />}
          {role === 'manager_dpo' && <ManagerView />}
        </div>
      </div>
      <AccessDeniedOverlay />
      <StudentSimulatorDrawer />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <SecurityProvider>
      <EduCrmShell />
    </SecurityProvider>
  );
}
