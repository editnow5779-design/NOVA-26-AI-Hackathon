import React from 'react';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { SecurityProvider, useSecurity } from './context/SecurityContext.jsx';
import { LoginPage } from './components/auth/LoginPage.jsx';
import { SecuritySimulatorBar } from './components/layout/SecuritySimulatorBar.jsx';
import { Sidebar } from './components/layout/Sidebar.jsx';
import { Header } from './components/layout/Header.jsx';
import { AccessDeniedOverlay } from './components/layout/AccessDeniedOverlay.jsx';
import { CounsellorWorkspace } from './components/counsellor/CounsellorWorkspace.jsx';
import { TeamLeadView } from './components/teamlead/TeamLeadView.jsx';
import { ManagerView } from './components/manager/ManagerView.jsx';
import { StudentSimulatorDrawer } from './components/simulator/StudentSimulatorDrawer.jsx';
import { ToastContainer } from './components/shared/ToastContainer.jsx';
import { CommandPalette } from './components/shared/CommandPalette.jsx';
import { ExportBlockedModal } from './components/shared/ExportBlockedModal.jsx';

function EduCrmShell() {
  const { activeView, allowedViews, isAuthenticated } = useSecurity();

  if (!isAuthenticated) {
    return (
      <>
        <LoginPage />
        <ToastContainer />
      </>
    );
  }

  const view = allowedViews.includes(activeView) ? activeView : allowedViews[0];

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F1F5F9] text-slate-900 dark:bg-[#0B0F19] dark:text-slate-100">
      <SecuritySimulatorBar />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar />
        <div className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden">
          <Header />
          {view === 'counsellor' && <CounsellorWorkspace />}
          {view === 'team_lead' && <TeamLeadView />}
          {view === 'manager_dpo' && <ManagerView />}
        </div>
      </div>
      <AccessDeniedOverlay />
      <ExportBlockedModal />
      <StudentSimulatorDrawer />
      <CommandPalette />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <SecurityProvider>
        <EduCrmShell />
      </SecurityProvider>
    </ThemeProvider>
  );
}
