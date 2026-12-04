import { useCallback, useState } from 'react';
import { AuditPlanPanel } from './components/AuditPlanPanel';
import { DepartmentsPanel } from './components/DepartmentsPanel';
import { LoginScreen } from './components/LoginScreen';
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
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const {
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
    verifiedDoctorsCount,
    pendingApprovalsCount,
    isDark,
    toggleDark,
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
  } = useClinicAdminState(showToast);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [inspectedAudit, setInspectedAudit] = useState<AuditEvent | null>(null);
  const [inspectedDoctor, setInspectedDoctor] = useState<DoctorProfile | null>(null);
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [planModalOpen, setPlanModalOpen] = useState(false);

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-body-lg">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        onLogin={login}
        errorMessage={authError}
        submitting={authSubmitting}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <TopNavHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isDark={isDark}
        onToggleDark={toggleDark}
        onResetDemo={resetToDefault}
        onLogout={logout}
        user={user}
        pendingCount={pendingApprovalsCount}
      />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
        {loading && doctors.length === 0 ? (
          <div className="p-gutter-xl text-center font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Loading clinic governance workspace...
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewPanel
                doctors={doctors}
                departments={departments}
                auditEvents={auditEvents}
                metrics={metrics}
                verifiedDoctorsCount={verifiedDoctorsCount}
                pendingApprovalsCount={pendingApprovalsCount}
                activePlan={activePlan}
                onVerifyDoctor={verifyDoctor}
                onInspectDoctor={setInspectedDoctor}
                onOpenOnboardModal={() => setOnboardOpen(true)}
                onInspectAudit={setInspectedAudit}
                onNavigateToAudit={() => setActiveTab('audit')}
              />
            )}

            {activeTab === 'departments' && (
              <DepartmentsPanel
                departments={departments}
                onAddDepartment={addDepartment}
                onUpdateDepartment={updateDepartment}
              />
            )}

            {activeTab === 'audit' && (
              <AuditPlanPanel
                activePlan={activePlan}
                metrics={metrics}
                verifiedDoctorsCount={verifiedDoctorsCount}
                auditEvents={auditEvents}
                onInspectAudit={setInspectedAudit}
                onOpenPlanModal={() => setPlanModalOpen(true)}
                onExportAuditCsv={exportAuditCsv}
              />
            )}
          </>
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
        onVerify={verifyDoctor}
        onRequestClarification={requestDoctorClarification}
      />

      <OnboardDoctorModal
        open={onboardOpen}
        departments={departments}
        onClose={() => setOnboardOpen(false)}
        onSubmit={addDoctorOnboarding}
      />

      <PlanSelectorModal
        open={planModalOpen}
        plans={plans}
        activePlanId={activePlan.id}
        onClose={() => setPlanModalOpen(false)}
        onSelectPlan={changeSubscriptionPlan}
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
