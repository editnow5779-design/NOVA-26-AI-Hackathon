import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { apiRequest, configureApi } from '../lib/api.js';
import { ROLE_META } from '../lib/constants.js';

const SecurityContext = createContext(null);

export function SecurityProvider({ children }) {
  const [role, setRoleState] = useState('counsellor');
  const [simulatedIp, setSimulatedIpState] = useState('10.24.0.15');
  const [deviceId, setDeviceIdState] = useState('DEV-GGN-01');
  const [lockout, setLockout] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [simulatorBarOpen, setSimulatorBarOpen] = useState(true);
  const [studentDrawerOpen, setStudentDrawerOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [watermarkTime, setWatermarkTime] = useState(() =>
    new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  const activeUser = ROLE_META[role] || ROLE_META.counsellor;

  const stateRef = useRef({ simulatedIp, deviceId, role, userId: activeUser.userId });
  stateRef.current = { simulatedIp, deviceId, role, userId: activeUser.userId };

  const pushToast = useCallback(({ type = 'info', title, message, duration = 4500 }) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    configureApi({
      getHeaders: () => ({
        'x-simulated-ip': stateRef.current.simulatedIp,
        'x-device-id': stateRef.current.deviceId,
        'x-user-role': stateRef.current.role,
        'x-user-id': stateRef.current.userId,
      }),
      onLockout: (payload) => {
        setLockout(payload);
      },
    });
  }, []);

  // Update live watermark clock every 15s
  useEffect(() => {
    const timer = setInterval(() => {
      setWatermarkTime(
        new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Log Ctrl+P / print attempts via backend DLP endpoint + red warning toast
  useEffect(() => {
    const handleBeforePrint = () => {
      pushToast({
        type: 'danger',
        title: 'BLOCKED — Printing Disabled (DPDP)',
        message: 'Student data is redacted from print output. This print attempt has been audit-logged.',
        duration: 6000,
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
  }, [pushToast, triggerRefresh]);

  // Verify access gate whenever IP / device / role changes
  const verifyGate = useCallback(async (nextIp, nextDevice, nextRole) => {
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
  }, [triggerRefresh]);

  const setRole = useCallback(
    (nextRole) => {
      setRoleState(nextRole);
      const meta = ROLE_META[nextRole];
      pushToast({
        type: 'info',
        title: `Switched to ${meta.label}`,
        message: `Acting as ${meta.userName} (${meta.subtitle})`,
        duration: 2800,
      });
      verifyGate(stateRef.current.simulatedIp, stateRef.current.deviceId, nextRole);
    },
    [pushToast, verifyGate]
  );

  const setSimulatedIp = useCallback(
    (nextIp) => {
      setSimulatedIpState(nextIp);
      verifyGate(nextIp, stateRef.current.deviceId, stateRef.current.role);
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
        pushToast({
          type: 'danger',
          title: 'HTTP 403 — Export Blocked!',
          message: 'Zero Data Exfiltration Policy triggered. Incident logged in Manager / DPO Audit Trail.',
          duration: 6000,
        });
        triggerRefresh();
      } else {
        pushToast({ type: 'danger', title: 'Export Denied', message: err.message });
      }
    }
  }, [pushToast, triggerRefresh]);

  return (
    <SecurityContext.Provider
      value={{
        role,
        activeUser,
        setRole,
        simulatedIp,
        setSimulatedIp,
        deviceId,
        setDeviceId,
        lockout,
        setLockout,
        verifyGate,
        toasts,
        pushToast,
        dismissToast,
        simulatorBarOpen,
        setSimulatorBarOpen,
        studentDrawerOpen,
        setStudentDrawerOpen,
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
