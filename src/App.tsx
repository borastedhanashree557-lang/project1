import { useState } from 'react';
import { AuditPlanPanel } from './components/AuditPlanPanel';
import { DepartmentsPanel } from './components/DepartmentsPanel';
import {
  AuditInspectorModal,
  DoctorReviewModal,
  OnboardDoctorModal,
  PlanSelectorModal,
} from './components/Modals';
import { OverviewPanel } from './components/OverviewPanel';
import { TopNavHeader } from './components/TopNavHeader';
import { useClinicAdminState } from './hooks/useClinicAdminState';
import { AdminTab, AuditEvent, DoctorProfile } from './types/clinic';

export default function App() {
  const {
    doctors,
    departments,
    auditEvents,
    activePlan,
    verifiedDoctorsCount,
    pendingApprovalsCount,
    isDark,
    toggleDark,
    verifyDoctor,
    requestDoctorClarification,
    addDoctorOnboarding,
    addDepartment,
    updateDepartment,
    changeSubscriptionPlan,
    logAuditExport,
    resetToDefault,
  } = useClinicAdminState();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [inspectedAudit, setInspectedAudit] = useState<AuditEvent | null>(null);
  const [inspectedDoctor, setInspectedDoctor] = useState<DoctorProfile | null>(null);
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleVerifyDoctor = (doctorId: string) => {
    const doc = doctors.find((d) => d.id === doctorId);
    verifyDoctor(doctorId);
    if (doc) {
      showToast(`${doc.name} verified and added to ${doc.specialty}.`);
    }
  };

  const handleClarification = (doctorId: string, note: string) => {
    const doc = doctors.find((d) => d.id === doctorId);
    requestDoctorClarification(doctorId, note);
    if (doc) {
      showToast(`Clarification requested for ${doc.name}.`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <TopNavHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isDark={isDark}
        onToggleDark={toggleDark}
        onResetDemo={() => {
          resetToDefault();
          showToast('Clinic governance state reset to initial baseline.');
        }}
        pendingCount={pendingApprovalsCount}
      />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
        {activeTab === 'overview' && (
          <OverviewPanel
            doctors={doctors}
            departments={departments}
            auditEvents={auditEvents}
            verifiedDoctorsCount={verifiedDoctorsCount}
            pendingApprovalsCount={pendingApprovalsCount}
            activePlan={activePlan}
            onVerifyDoctor={handleVerifyDoctor}
            onInspectDoctor={setInspectedDoctor}
            onOpenOnboardModal={() => setOnboardOpen(true)}
            onInspectAudit={setInspectedAudit}
            onNavigateToAudit={() => setActiveTab('audit')}
          />
        )}

        {activeTab === 'departments' && (
          <DepartmentsPanel
            departments={departments}
            onAddDepartment={(input) => {
              addDepartment(input);
              showToast(`Department "${input.name}" created.`);
            }}
            onUpdateDepartment={(id, updates) => {
              updateDepartment(id, updates);
              showToast('Department capacity & room allocation saved.');
            }}
          />
        )}

        {activeTab === 'audit' && (
          <AuditPlanPanel
            activePlan={activePlan}
            verifiedDoctorsCount={verifiedDoctorsCount}
            auditEvents={auditEvents}
            onInspectAudit={setInspectedAudit}
            onOpenPlanModal={() => setPlanModalOpen(true)}
            onExportAuditCsv={(count) => {
              logAuditExport(count);
              showToast(`Exported ${count} audit records to CSV.`);
            }}
          />
        )}
      </main>

      {/* Interactive Modals */}
      <AuditInspectorModal
        event={inspectedAudit}
        onClose={() => setInspectedAudit(null)}
      />

      <DoctorReviewModal
        doctor={inspectedDoctor}
        onClose={() => setInspectedDoctor(null)}
        onVerify={handleVerifyDoctor}
        onRequestClarification={handleClarification}
      />

      <OnboardDoctorModal
        open={onboardOpen}
        departments={departments}
        onClose={() => setOnboardOpen(false)}
        onSubmit={(input) => {
          addDoctorOnboarding(input);
          showToast(`${input.name} added to verification queue.`);
        }}
      />

      <PlanSelectorModal
        open={planModalOpen}
        activePlanId={activePlan.id}
        onClose={() => setPlanModalOpen(false)}
        onSelectPlan={(planId) => {
          changeSubscriptionPlan(planId);
          showToast('Tenant subscription plan updated.');
        }}
      />

      {/* Non-intrusive Action Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-md bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface font-body text-body-md shadow-lg border border-light-outline-variant/20"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
