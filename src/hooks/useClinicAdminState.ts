import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_AUDIT_EVENTS,
  INITIAL_DEPARTMENTS,
  INITIAL_DOCTORS,
  SUBSCRIPTION_PLANS,
} from '../data/initialClinicData';
import {
  AuditCategory,
  AuditEvent,
  Department,
  DoctorProfile,
  SubscriptionPlan,
} from '../types/clinic';

const STORAGE_KEY = 'medicare_sahyadri_admin_v1';

interface PersistedState {
  doctors: DoctorProfile[];
  departments: Department[];
  auditEvents: AuditEvent[];
  activePlanId: SubscriptionPlan['id'];
}

function generateHash(seed: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const part = (hash >>> 0).toString(16).padStart(8, '0');
  return (part + part + part + part + part + part).slice(0, 48);
}

function formatNowTime(): { display: string; iso: string } {
  const now = new Date();
  const display = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return { display, iso: now.toISOString() };
}

export function useClinicAdminState() {
  const [state, setState] = useState<PersistedState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed.doctors && parsed.departments && parsed.auditEvents && parsed.activePlanId) {
          return parsed;
        }
      }
    } catch {
      // Ignore corrupted localStorage and fall back to default state
    }
    return {
      doctors: INITIAL_DOCTORS,
      departments: INITIAL_DEPARTMENTS,
      auditEvents: INITIAL_AUDIT_EVENTS,
      activePlanId: 'pro',
    };
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('medicare_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('medicare_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  const appendAuditEvent = useCallback(
    (
      prevEvents: AuditEvent[],
      params: {
        eventType: string;
        resourceId: string;
        actorName?: string;
        actorId?: string;
        detailSuffix?: string;
        category: AuditCategory;
        summary: string;
      }
    ): AuditEvent[] => {
      const { display, iso } = formatNowTime();
      const previousHash = prevEvents[0]?.sha256Hash ?? '0000000000000000';
      const newId = `AUD-${9043 + prevEvents.length}`;
      const newEvent: AuditEvent = {
        id: newId,
        eventType: params.eventType,
        resourceId: params.resourceId,
        actorName: params.actorName ?? 'Rajendra Sawant',
        actorId: params.actorId ?? 'ADM-0012',
        detailSuffix: params.detailSuffix,
        category: params.category,
        timestamp: display,
        isoTimestamp: iso,
        ipAddress: '10.24.18.8',
        tenantId: 'SAHYADRI',
        isolationStatus: 'Enforced',
        sha256Hash: generateHash(`${newId}-${params.eventType}-${iso}-${previousHash}`),
        previousHash,
        summary: params.summary,
      };
      return [newEvent, ...prevEvents];
    },
    []
  );

  const verifyDoctor = useCallback(
    (doctorId: string) => {
      setState((prev) => {
        const target = prev.doctors.find((d) => d.id === doctorId);
        if (!target || target.status === 'Verified') return prev;

        const { display } = formatNowTime();
        const updatedDoctors = prev.doctors.map((doc) =>
          doc.id === doctorId
            ? {
                ...doc,
                status: 'Verified' as const,
                verifiedAt: `Today, ${display}`,
                verifiedBy: 'Rajendra Sawant (ADM-0012)',
              }
            : doc
        );

        const updatedDepartments = prev.departments.map((dept) => {
          if (dept.id !== target.departmentId) return dept;
          const alreadyListed = dept.leadClinicians.some((c) => c.id === target.id);
          return {
            ...dept,
            active: true,
            verifiedDoctorsCount: dept.verifiedDoctorsCount + 1,
            utilizationPct: dept.utilizationPct === 0 ? 64 : dept.utilizationPct,
            headDoctor:
              dept.headDoctor === 'Pending onboarding' ? target.name : dept.headDoctor,
            leadClinicians: alreadyListed
              ? dept.leadClinicians
              : [
                  ...dept.leadClinicians,
                  {
                    id: target.id,
                    name: target.name,
                    mmcReg: target.mmcReg,
                    shift: '10:00 AM – 02:00 PM',
                  },
                ],
          };
        });

        const updatedEvents = appendAuditEvent(prev.auditEvents, {
          eventType: 'DoctorProfileVerified',
          resourceId: target.id,
          detailSuffix: target.mmcReg,
          category: 'Verification',
          summary: `Verified credentials for ${target.name} (${target.specialty}) under ${target.mmcReg}. Assigned to ${target.specialty} OPD.`,
        });

        return {
          ...prev,
          doctors: updatedDoctors,
          departments: updatedDepartments,
          auditEvents: updatedEvents,
        };
      });
    },
    [appendAuditEvent]
  );

  const requestDoctorClarification = useCallback(
    (doctorId: string, note: string) => {
      setState((prev) => {
        const target = prev.doctors.find((d) => d.id === doctorId);
        if (!target) return prev;
        const updatedDoctors = prev.doctors.map((doc) =>
          doc.id === doctorId
            ? {
                ...doc,
                status: 'ClarificationRequested' as const,
                notes: note.trim() || 'Additional MMC registration document requested.',
              }
            : doc
        );
        const updatedEvents = appendAuditEvent(prev.auditEvents, {
          eventType: 'DoctorClarificationRequested',
          resourceId: target.id,
          detailSuffix: 'KYC Hold',
          category: 'Verification',
          summary: `Placed ${target.name} onboarding on hold: ${note.trim() || 'Clarification requested on MMC credentials.'}`,
        });
        return { ...prev, doctors: updatedDoctors, auditEvents: updatedEvents };
      });
    },
    [appendAuditEvent]
  );

  const addDoctorOnboarding = useCallback(
    (input: {
      name: string;
      specialty: string;
      departmentId: string;
      mmcReg: string;
      qualification: string;
      experienceYears: number;
    }) => {
      setState((prev) => {
        const newId = `DOC-${1057 + prev.doctors.length}`;
        const newDoctor: DoctorProfile = {
          id: newId,
          name: input.name,
          specialty: input.specialty,
          departmentId: input.departmentId,
          mmcReg: input.mmcReg,
          qualification: input.qualification,
          experienceYears: input.experienceYears,
          submittedAt: `Today, ${formatNowTime().display}`,
          status: 'Pending',
          documents: {
            mmcCertificate: true,
            identityKyc: true,
            degreeProof: true,
          },
          notes: 'Submitted via tenant administrator onboarding desk.',
        };

        const updatedEvents = appendAuditEvent(prev.auditEvents, {
          eventType: 'DoctorOnboardingSubmitted',
          resourceId: newId,
          detailSuffix: input.mmcReg,
          category: 'Verification',
          summary: `Added ${input.name} (${input.specialty}) to credential verification queue.`,
        });

        return {
          ...prev,
          doctors: [newDoctor, ...prev.doctors],
          auditEvents: updatedEvents,
        };
      });
    },
    [appendAuditEvent]
  );

  const addDepartment = useCallback(
    (input: { name: string; rooms: string; dailySlotCapacity: number; headDoctor: string }) => {
      setState((prev) => {
        const newDept: Department = {
          id: `dept-${Date.now().toString(36)}`,
          name: input.name,
          rooms: input.rooms,
          verifiedDoctorsCount: 0,
          dailySlotCapacity: input.dailySlotCapacity,
          utilizationPct: 0,
          headDoctor: input.headDoctor || 'Pending assignment',
          active: true,
          leadClinicians: [],
        };

        const updatedEvents = appendAuditEvent(prev.auditEvents, {
          eventType: 'DepartmentCreated',
          resourceId: newDept.id.toUpperCase(),
          detailSuffix: input.rooms,
          category: 'Governance',
          summary: `Created department "${input.name}" allocated to ${input.rooms} with ${input.dailySlotCapacity} daily OPD slots.`,
        });

        return {
          ...prev,
          departments: [...prev.departments, newDept],
          auditEvents: updatedEvents,
        };
      });
    },
    [appendAuditEvent]
  );

  const updateDepartment = useCallback(
    (departmentId: string, updates: { rooms: string; dailySlotCapacity: number; active: boolean }) => {
      setState((prev) => {
        const target = prev.departments.find((d) => d.id === departmentId);
        if (!target) return prev;

        const updatedDepartments = prev.departments.map((d) =>
          d.id === departmentId ? { ...d, ...updates } : d
        );

        const updatedEvents = appendAuditEvent(prev.auditEvents, {
          eventType: 'DepartmentUpdated',
          resourceId: target.name.replace(/\s+/g, '-').toUpperCase(),
          detailSuffix: updates.rooms,
          category: 'Governance',
          summary: `Updated ${target.name} allocation (${updates.rooms}, ${updates.dailySlotCapacity} slots/day, ${updates.active ? 'Active' : 'Paused'}).`,
        });

        return {
          ...prev,
          departments: updatedDepartments,
          auditEvents: updatedEvents,
        };
      });
    },
    [appendAuditEvent]
  );

  const changeSubscriptionPlan = useCallback(
    (planId: SubscriptionPlan['id']) => {
      setState((prev) => {
        if (prev.activePlanId === planId) return prev;
        const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId);
        if (!plan) return prev;

        const updatedEvents = appendAuditEvent(prev.auditEvents, {
          eventType: 'SubscriptionPlanUpdated',
          resourceId: `PLAN-${plan.id.toUpperCase()}`,
          detailSuffix: plan.name,
          category: 'Governance',
          summary: `Tenant subscription updated to ${plan.name} (${plan.priceInr}/${plan.billingCycle}). Entitlements synchronized immediately.`,
        });

        return {
          ...prev,
          activePlanId: planId,
          auditEvents: updatedEvents,
        };
      });
    },
    [appendAuditEvent]
  );

  const logAuditExport = useCallback(
    (count: number) => {
      setState((prev) => ({
        ...prev,
        auditEvents: appendAuditEvent(prev.auditEvents, {
          eventType: 'AuditLogExported',
          resourceId: `CSV-${count}ROWS`,
          detailSuffix: 'SHA-256 Verified',
          category: 'Security',
          summary: `Exported ${count} tamper-resistant audit records in CSV format for regulatory compliance review.`,
        }),
      }));
    },
    [appendAuditEvent]
  );

  const resetToDefault = useCallback(() => {
    const fresh: PersistedState = {
      doctors: INITIAL_DOCTORS,
      departments: INITIAL_DEPARTMENTS,
      auditEvents: INITIAL_AUDIT_EVENTS,
      activePlanId: 'pro',
    };
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
  }, []);

  const verifiedDoctorsCount = useMemo(() => {
    const verifiedQueueDoctors = state.doctors.filter((d) => d.status === 'Verified').length;
    return 12 + verifiedQueueDoctors;
  }, [state.doctors]);

  const pendingApprovalsCount = useMemo(
    () => state.doctors.filter((d) => d.status === 'Pending').length,
    [state.doctors]
  );

  const activePlan = useMemo(
    () => SUBSCRIPTION_PLANS.find((p) => p.id === state.activePlanId) ?? SUBSCRIPTION_PLANS[1],
    [state.activePlanId]
  );

  return {
    doctors: state.doctors,
    departments: state.departments,
    auditEvents: state.auditEvents,
    activePlan,
    verifiedDoctorsCount,
    pendingApprovalsCount,
    isDark,
    toggleDark: () => setIsDark((d) => !d),
    verifyDoctor,
    requestDoctorClarification,
    addDoctorOnboarding,
    addDepartment,
    updateDepartment,
    changeSubscriptionPlan,
    logAuditExport,
    resetToDefault,
  };
}
