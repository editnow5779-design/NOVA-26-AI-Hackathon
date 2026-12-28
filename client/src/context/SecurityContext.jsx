import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { apiRequest, configureApi } from '../lib/api.js';
import { ROLE_META } from '../lib/constants.js';
import { clearSyncState } from '../lib/sessionSync.js';

const SecurityContext = createContext(null);
const SESSION_KEY = 'educrm_session';

function loadInitialSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.token && parsed?.user?.role) return parsed;
  } catch {}
  return null;
}

export const ALLOWED_VIEWS_BY_ROLE = {
  counsellor: ['counsellor'],
  team_lead: ['team_lead', 'counsellor'],
  manager_dpo: ['manager_dpo', 'team_lead', 'counsellor'],
};

export function SecurityProvider({ children }) {
  const initialSession = loadInitialSession();
  const [session, setSession] = useState(initialSession);
  const authRole = session?.user?.role || 'counsellor';
  const [activeView, setActiveViewState] = useState(initialSession?.user?.role || 'counsellor');
  const [simulatedIp, setSimulatedIpState] = useState('10.24.0.15');
  const [deviceId, setDeviceIdState] = useState('DEV-GGN-01');
  const [lockout, setLockout] = useState(null);
  const [exportBlockedModal, setExportBlockedModal] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [simulatorBarOpen, setSimulatorBarOpen] = useState(false);
  const [studentDrawerOpen, setStudentDrawerOpen] = useState(false);
  const [studentPortalOpen, setStudentPortalOpen] = useState(false);
  const [demoTourOpen, setDemoTourOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [pendingStudentId, setPendingStudentId] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [watermarkTime, setWatermarkTime] = useState(() =>
    new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  const isAuthenticated = Boolean(session?.token);
  const role = authRole;
  const activeUser = session?.user
    ? {
        id: session.user.role,
        userId: session.user.id,
        userName: session.user.name,
        label: ROLE_META[session.user.role]?.label || session.user.role,
      }
    : ROLE_META.counsellor;

  const allowedViews = ALLOWED_VIEWS_BY_ROLE[authRole] || ['counsellor'];

  const stateRef = useRef({ simulatedIp, deviceId, role: authRole, userId: activeUser.userId, token: session?.token, activeView });
  stateRef.current = {
    simulatedIp,
    deviceId,
    role: authRole,
    userId: activeUser.userId,
    token: session?.token,
    activeView,
  };

  // Deduplicated toast bus so identical alerts never stack 3x
  const pushToast = useCallback(({ type = 'info', title, message, duration = 4000 }) => {
    setToasts((prev) => {
      const duplicate = prev.some((t) => t.title === title && t.message === message);
      if (duplicate) return prev;
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setTimeout(() => {
        setToasts((curr) => curr.filter((t) => t.id !== id));
      }, duration);
      return [...prev.slice(-2), { id, type, title, message }];
    });
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  const apiConfiguredRef = useRef(false);
  const getHeadersCallback = useCallback(() => {
    const headers = {
      'x-simulated-ip': stateRef.current.simulatedIp,
      'x-device-id': stateRef.current.deviceId,
      'x-user-role': stateRef.current.role,
      'x-user-id': stateRef.current.userId,
    };
    if (stateRef.current.token) {
      headers.Authorization = `Bearer ${stateRef.current.token}`;
    }
    return headers;
  }, []);

  // Configure API synchronously BEFORE child views mount (prevents spurious 403 race on DPO reload!)
  if (!apiConfiguredRef.current) {
    configureApi({
      getHeaders: getHeadersCallback,
      onLockout: (payload) => {
        if (stateRef.current.token) {
          setLockout(payload);
        }
      },
    });
    apiConfiguredRef.current = true;
  }

  useEffect(() => {
    configureApi({
      getHeaders: getHeadersCallback,
      onLockout: (payload) => {
        if (stateRef.current.token) {
          setLockout(payload);
        }
      },
    });
  }, [getHeadersCallback]);

  useEffect(() => {
    const timer = setInterval(() => {
      setWatermarkTime(
        new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Log Ctrl+P print attempts (only when authenticated)
  useEffect(() => {
    if (!isAuthenticated) return;
    const handleBeforePrint = () => {
      pushToast({
        type: 'danger',
        title: 'BLOCKED — Printing Disabled (DPDP)',
        message: 'Student data redacted from print output. Incident audit-logged.',
        duration: 5500,
      });
      apiRequest('/api/security/print-attempt', {
        method: 'POST',
        body: { view: stateRef.current.role },
        suppressLockout: true,
      })
        .then(() => triggerRefresh())
        .catch(() => {});
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    return () => window.removeEventListener('beforeprint', handleBeforePrint);
  }, [isAuthenticated, pushToast, triggerRefresh]);

  // Global Ctrl+K / Cmd+K Command Palette (only when authenticated)
  useEffect(() => {
    if (!isAuthenticated) return;
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthenticated]);

  const verifyGate = useCallback(
    async (nextIp, nextDevice, nextRole) => {
      if (!stateRef.current.token) return;
      const meta = ROLE_META[nextRole] || ROLE_META.counsellor;
      try {
        await apiRequest('/api/students?limit=1', {
          headers: {
            'x-simulated-ip': nextIp,
            'x-device-id': nextDevice,
            'x-user-role': nextRole,
            'x-user-id': meta.userId,
          },
        });
        setLockout(null);
        triggerRefresh();
      } catch (err) {
        if (err.status === 403 && err.data?.code) {
          setLockout(err.data);
        }
      }
    },
    [triggerRefresh]
  );

  const login = useCallback(
    async (email, password) => {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        skipAuth: true,
        suppressLockout: true,
        headers: {
          'x-simulated-ip': stateRef.current.simulatedIp,
          'x-device-id': stateRef.current.deviceId,
        },
        body: { email, password },
      });
      const nextSession = { token: res.token, user: res.user, expiresAt: res.expiresAt };
      setSession(nextSession);
      setActiveViewState(res.user.role);
      setLockout(null);
      try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
      } catch {}
      pushToast({
        type: 'success',
        title: `Welcome, ${res.user.name}`,
        message: `Signed in as ${ROLE_META[res.user.role]?.label} on ${stateRef.current.deviceId}`,
        duration: 3000,
      });
      triggerRefresh();
      return res;
    },
    [pushToast, triggerRefresh]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST', suppressLockout: true });
    } catch {}
    setSession(null);
    setLockout(null);
    setExportBlockedModal(null);
    setCommandPaletteOpen(false);
    setStudentDrawerOpen(false);
    setSimulatorBarOpen(false);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {}
  }, []);

  const setActiveView = useCallback(
    (nextView) => {
      const allowed = ALLOWED_VIEWS_BY_ROLE[stateRef.current.role] || ['counsellor'];
      if (!allowed.includes(nextView)) {
        pushToast({
          type: 'warning',
          title: 'Restricted by RBAC',
          message: `Your role (${ROLE_META[stateRef.current.role]?.label}) cannot open this view.`,
        });
        return;
      }
      setActiveViewState(nextView);
    },
    [pushToast]
  );

  // Backwards-compatible alias that ONLY navigates within allowed views (never escalates role!)
  const setRole = setActiveView;

  const setSimulatedIp = useCallback(
    (nextIp) => {
      setSimulatedIpState(nextIp);
      verifyGate(nextIp, stateRef.current.deviceId, stateRef.current.role);
    },
    [verifyGate]
  );

  const restoreAccess = useCallback(
    (nextIp, nextDevice) => {
      setSimulatedIpState(nextIp);
      setDeviceIdState(nextDevice);
      stateRef.current.simulatedIp = nextIp;
      stateRef.current.deviceId = nextDevice;
      verifyGate(nextIp, nextDevice, stateRef.current.role);
    },
    [verifyGate]
  );

  const setDeviceId = useCallback(
    (nextDevice) => {
      setDeviceIdState(nextDevice);
      verifyGate(stateRef.current.simulatedIp, nextDevice, stateRef.current.role);
    },
    [verifyGate]
  );

  const attemptBlockedExport = useCallback(async () => {
    try {
      await apiRequest('/api/students/export?format=csv', { suppressLockout: false });
    } catch (err) {
      if (err.code === 'BLOCKED_EXPORT') {
        setExportBlockedModal({
          message: err.data?.message || err.message,
          ip: stateRef.current.simulatedIp,
          deviceId: stateRef.current.deviceId,
          code: err.code,
        });
        triggerRefresh();
      } else {
        pushToast({ type: 'danger', title: 'Export denied', message: err.message });
      }
    }
  }, [pushToast, triggerRefresh]);

  const jumpToStudent = useCallback((studentId) => {
    setPendingStudentId(studentId);
    setActiveViewState('counsellor');
  }, []);

  const resetDemoSync = useCallback(() => {
    clearSyncState();
    triggerRefresh();
    pushToast({
      type: 'info',
      title: 'Session sync cache cleared',
      message: 'Reloading clean state directly from backend.',
      duration: 2800,
    });
  }, [triggerRefresh, pushToast]);

  return (
    <SecurityContext.Provider
      value={{
        session,
        isAuthenticated,
        login,
        logout,
        role,
        activeView,
        setActiveView,
        allowedViews,
        activeUser,
        setRole,
        simulatedIp,
        setSimulatedIp,
        deviceId,
        setDeviceId,
        restoreAccess,
        lockout,
        setLockout,
        exportBlockedModal,
        setExportBlockedModal,
        verifyGate,
        toasts,
        pushToast,
        dismissToast,
        simulatorBarOpen,
        setSimulatorBarOpen,
        studentDrawerOpen,
        setStudentDrawerOpen,
        studentPortalOpen,
        setStudentPortalOpen,
        demoTourOpen,
        setDemoTourOpen,
        resetDemoSync,
        commandPaletteOpen,
        setCommandPaletteOpen,
        pendingStudentId,
        setPendingStudentId,
        jumpToStudent,
        refreshTick,
        triggerRefresh,
        watermarkTime,
        attemptBlockedExport,
      }}
    >
      {children}
    </SecurityContext.Provider>
  );
}

export function useSecurity() {
  const ctx = useContext(SecurityContext);
  if (!ctx) throw new Error('useSecurity must be used inside SecurityProvider');
  return ctx;
}
