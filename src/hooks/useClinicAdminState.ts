import { useCallback, useEffect, useState } from 'react';
import { INITIAL_METRICS, SUBSCRIPTION_PLANS } from '../data/initialClinicData';
import {
  ApiClientError,
  apiClient,
  getStoredToken,
  setStoredToken,
} from '../services/apiClient';
import {
  AuditCategory,
  AuditEvent,
  AuthUser,
  ClinicMetrics,
  Department,
  DoctorProfile,
  SubscriptionPlan,
} from '../types/clinic';

export function useClinicAdminState(onNotify?: (message: string) => void) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(() => Boolean(getStoredToken()));
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(SUBSCRIPTION_PLANS);
  const [activePlan, setActivePlan] = useState<SubscriptionPlan>(SUBSCRIPTION_PLANS[1]);
  const [metrics, setMetrics] = useState<ClinicMetrics>(INITIAL_METRICS);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('medicare_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('medicare_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  const handleApiError = useCallback(
    (err: unknown, fallbackMessage: string) => {
      if (err instanceof ApiClientError) {
        if (err.status === 401) {
          setStoredToken(null);
          setUser(null);
        }
        onNotify?.(err.message);
        return;
      }
      onNotify?.(fallbackMessage);
    },
    [onNotify]
  );

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    try {
      const [overview, doctorList, departmentList, planList, events] = await Promise.all([
        apiClient.getOverview(),
        apiClient.listDoctors(),
        apiClient.listDepartments(),
        apiClient.listPlans(),
        apiClient.listAuditEvents(200),
      ]);
      setMetrics(overview.metrics);
      setActivePlan(overview.activePlan);
      setDoctors(doctorList);
      setDepartments(departmentList);
      setPlans(planList);
      setAuditEvents(events);
    } catch (err) {
      handleApiError(err, 'Failed to load clinic administration data.');
    } finally {
      setLoading(false);
    }
  }, [handleApiError]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }

    let cancelled = false;
    apiClient
      .me()
      .then(async ({ user: profile }) => {
        if (cancelled) return;
        setUser(profile);
        await loadWorkspaceData();
      })
      .catch(() => {
        if (cancelled) return;
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loadWorkspaceData]);

  const login = useCallback(
    async (email: string, password: string) => {
      setAuthSubmitting(true);
      setAuthError(null);
      try {
        const result = await apiClient.login(email, password);
        setStoredToken(result.token);
        setUser(result.user);
        await loadWorkspaceData();
      } catch (err) {
        if (err instanceof ApiClientError) {
          setAuthError(err.message);
        } else {
          setAuthError('Unable to reach backend authentication service.');
        }
      } finally {
        setAuthSubmitting(false);
      }
    },
    [loadWorkspaceData]
  );

  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
    } catch {
      // Ignore logout network failures
    } finally {
      setStoredToken(null);
      setUser(null);
      setDoctors([]);
      setDepartments([]);
      setAuditEvents([]);
    }
  }, []);

  const verifyDoctor = useCallback(
    async (doctorId: string) => {
      try {
        const { doctor, department, auditEvent } = await apiClient.verifyDoctor(doctorId);
        setDoctors((prev) => prev.map((d) => (d.id === doctor.id ? doctor : d)));
        setDepartments((prev) => prev.map((dept) => (dept.id === department.id ? department : dept)));
        setAuditEvents((prev) => [auditEvent, ...prev]);
        setMetrics((prev) => ({
          ...prev,
          verifiedDoctorsCount: prev.verifiedDoctorsCount + 1,
          pendingApprovalsCount: Math.max(0, prev.pendingApprovalsCount - 1),
        }));
        onNotify?.(`${doctor.name} verified and added to ${doctor.specialty}.`);
      } catch (err) {
        handleApiError(err, 'Failed to verify doctor profile.');
      }
    },
    [handleApiError, onNotify]
  );

  const requestDoctorClarification = useCallback(
    async (doctorId: string, note: string) => {
      try {
        const { doctor, auditEvent } = await apiClient.requestDoctorClarification(doctorId, note);
        setDoctors((prev) => prev.map((d) => (d.id === doctor.id ? doctor : d)));
        setAuditEvents((prev) => [auditEvent, ...prev]);
        setMetrics((prev) => ({
          ...prev,
          pendingApprovalsCount: prev.pendingApprovalsCount,
        }));
        onNotify?.(`Clarification requested for ${doctor.name}.`);
      } catch (err) {
        handleApiError(err, 'Failed to request clarification.');
      }
    },
    [handleApiError, onNotify]
  );

  const addDoctorOnboarding = useCallback(
    async (input: {
      name: string;
      specialty: string;
      departmentId: string;
      mmcReg: string;
      qualification: string;
      experienceYears: number;
    }) => {
      try {
        const { doctor, auditEvent } = await apiClient.onboardDoctor({
          name: input.name,
          departmentId: input.departmentId,
          mmcReg: input.mmcReg,
          qualification: input.qualification,
          experienceYears: input.experienceYears,
        });
        setDoctors((prev) => [doctor, ...prev]);
        setAuditEvents((prev) => [auditEvent, ...prev]);
        setMetrics((prev) => ({
          ...prev,
          pendingApprovalsCount: prev.pendingApprovalsCount + 1,
        }));
        onNotify?.(`${doctor.name} added to verification queue.`);
      } catch (err) {
        handleApiError(err, 'Failed to onboard doctor.');
      }
    },
    [handleApiError, onNotify]
  );

  const addDepartment = useCallback(
    async (input: { name: string; rooms: string; dailySlotCapacity: number; headDoctor: string }) => {
      try {
        const { department, auditEvent } = await apiClient.createDepartment(input);
        setDepartments((prev) => [...prev, department]);
        setAuditEvents((prev) => [auditEvent, ...prev]);
        onNotify?.(`Department "${department.name}" created.`);
      } catch (err) {
        handleApiError(err, 'Failed to create department.');
      }
    },
    [handleApiError, onNotify]
  );

  const updateDepartment = useCallback(
    async (
      departmentId: string,
      updates: { rooms: string; dailySlotCapacity: number; active: boolean }
    ) => {
      try {
        const { department, auditEvent } = await apiClient.updateDepartment(departmentId, updates);
        setDepartments((prev) => prev.map((d) => (d.id === department.id ? department : d)));
        setAuditEvents((prev) => [auditEvent, ...prev]);
        onNotify?.('Department capacity & room allocation saved.');
      } catch (err) {
        handleApiError(err, 'Failed to update department.');
      }
    },
    [handleApiError, onNotify]
  );

  const changeSubscriptionPlan = useCallback(
    async (planId: SubscriptionPlan['id']) => {
      try {
        const { activePlan: updatedPlan, auditEvent } = await apiClient.changePlan(planId);
        setActivePlan(updatedPlan);
        if (auditEvent) {
          setAuditEvents((prev) => [auditEvent, ...prev]);
        }
        onNotify?.('Tenant subscription plan updated.');
      } catch (err) {
        handleApiError(err, 'Failed to switch subscription plan.');
      }
    },
    [handleApiError, onNotify]
  );

  const exportAuditCsv = useCallback(
    async (params: { category?: 'All' | AuditCategory; search?: string }) => {
      try {
        const { blob, count } = await apiClient.exportAuditCsv(params);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${(user?.tenantId ?? 'sahyadri').toLowerCase()}-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        const refreshed = await apiClient.listAuditEvents(200);
        setAuditEvents(refreshed);
        onNotify?.(`Exported ${count} audit records to CSV.`);
      } catch (err) {
        handleApiError(err, 'Failed to export audit logs.');
      }
    },
    [handleApiError, onNotify, user?.tenantId]
  );

  const resetToDefault = useCallback(async () => {
    try {
      await apiClient.resetDemo();
      await loadWorkspaceData();
      onNotify?.('Clinic governance state reset to initial baseline.');
    } catch (err) {
      handleApiError(err, 'Failed to reset clinic demo state.');
    }
  }, [handleApiError, loadWorkspaceData, onNotify]);

  const pendingApprovalsCount = doctors.filter((d) => d.status === 'Pending').length;

  return {
    user,
    authChecking,
    authSubmitting,
    authError,
    loading,
    doctors,
    departments,
    auditEvents,
    plans,
    activePlan,
    metrics,
    verifiedDoctorsCount: metrics.verifiedDoctorsCount,
    pendingApprovalsCount,
    isDark,
    toggleDark: () => setIsDark((d) => !d),
    login,
    logout,
    verifyDoctor,
    requestDoctorClarification,
    addDoctorOnboarding,
    addDepartment,
    updateDepartment,
    changeSubscriptionPlan,
    exportAuditCsv,
    resetToDefault,
  };
}
