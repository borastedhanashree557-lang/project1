import React, { useMemo, useState } from 'react';
import {
  AuditEvent,
  ClinicMetrics,
  Department,
  DoctorProfile,
  SubscriptionPlan,
} from '../types/clinic';

interface OverviewPanelProps {
  doctors: DoctorProfile[];
  departments: Department[];
  auditEvents: AuditEvent[];
  metrics: ClinicMetrics;
  verifiedDoctorsCount: number;
  pendingApprovalsCount: number;
  activePlan: SubscriptionPlan;
  onVerifyDoctor: (doctorId: string) => void;
  onInspectDoctor: (doctor: DoctorProfile) => void;
  onOpenOnboardModal: () => void;
  onInspectAudit: (event: AuditEvent) => void;
  onNavigateToAudit: () => void;
}

export const OverviewPanel: React.FC<OverviewPanelProps> = ({
  doctors,
  auditEvents,
  metrics,
  verifiedDoctorsCount,
  pendingApprovalsCount,
  activePlan,
  onVerifyDoctor,
  onInspectDoctor,
  onOpenOnboardModal,
  onInspectAudit,
  onNavigateToAudit,
}) => {
  const [queueFilter, setQueueFilter] = useState<'all' | 'pending'>('all');

  const visibleDoctors = useMemo(() => {
    if (queueFilter === 'pending') {
      return doctors.filter((d) => d.status !== 'Verified');
    }
    return doctors;
  }, [doctors, queueFilter]);

  const recentEvents = useMemo(() => auditEvents.slice(0, 5), [auditEvents]);

  return (
    <section id="adm-panel-overview" className="flex flex-col gap-gutter-xl">
      <div className="flex flex-col gap-gutter-lg">
        {/* Hero Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Clinic administration &amp; governance
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty mt-1">
              Manage verified doctors, department capacity, tenant subscription entitlements, and security audit logs.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateToAudit}
            className="self-start md:self-auto px-3 py-1.5 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-primary dark:text-dark-primary font-label text-label-md whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
          >
            Hospital Subscription · {activePlan.name}
          </button>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_16px_rgba(26,28,26,0.05)]">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Verified doctors
            </p>
            <p
              id="adm-doc-count"
              className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-1"
            >
              {verifiedDoctorsCount}
            </p>
            <p
              id="adm-pending-count"
              className={`font-body text-body-md tabular-nums mt-0.5 ${
                pendingApprovalsCount > 0
                  ? 'text-light-secondary dark:text-dark-secondary'
                  : 'text-success dark:text-dark-primary'
              }`}
            >
              {pendingApprovalsCount} pending approval
            </p>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_16px_rgba(26,28,26,0.05)]">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Registered patients
            </p>
            <p className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-1">
              {metrics.registeredPatientsCount.toLocaleString()}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              Tenant-isolated records
            </p>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_16px_rgba(26,28,26,0.05)]">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Monthly appointments
            </p>
            <p className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-1">
              {metrics.monthlyAppointmentsCount.toLocaleString()}
            </p>
            <p className="font-body text-body-md text-success dark:text-dark-primary tabular-nums mt-0.5">
              {metrics.slotCompletionPct}% slot completion
            </p>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_16px_rgba(26,28,26,0.05)]">
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Cross-tenant isolation
            </p>
            <p className="font-display text-headline-lg text-light-primary dark:text-dark-primary tabular-nums mt-1">
              {metrics.crossTenantIsolationPct}%
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              {metrics.unauthorizedAttempts} unauthorized attempts
            </p>
          </article>
        </div>
      </div>

      {/* Doctor Verification Queue + Recent Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Doctor Verification Queue (6 cols) */}
        <div className="lg:col-span-6 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_16px_rgba(26,28,26,0.05)] flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Doctor verification queue
              </h2>
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Admin sign-off required
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center p-0.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => setQueueFilter('all')}
                  className={`px-2.5 py-1 rounded font-label text-label-md cursor-pointer transition-colors ${
                    queueFilter === 'all'
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-xs'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  All ({doctors.length})
                </button>
                <button
                  type="button"
                  onClick={() => setQueueFilter('pending')}
                  className={`px-2.5 py-1 rounded font-label text-label-md cursor-pointer transition-colors ${
                    queueFilter === 'pending'
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-xs'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  Pending ({pendingApprovalsCount})
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenOnboardModal}
                className="px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                + Onboard
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm" id="verification-list">
            {visibleDoctors.length === 0 ? (
              <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-center">
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  All doctor profiles verified
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  No pending MMC registrations awaiting administrator sign-off.
                </p>
              </div>
            ) : (
              visibleDoctors.map((doc) => (
                <div
                  key={doc.id}
                  data-verify-row
                  className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectDoctor(doc)}
                        className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary text-left cursor-pointer"
                      >
                        {doc.name}
                      </button>
                      {doc.status === 'Pending' && (
                        <span className="verify-status px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-md">
                          Pending
                        </span>
                      )}
                      {doc.status === 'Verified' && (
                        <span className="verify-status px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                          Verified
                        </span>
                      )}
                      {doc.status === 'ClarificationRequested' && (
                        <span className="verify-status px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md">
                          On Hold
                        </span>
                      )}
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {doc.specialty} · {doc.mmcReg}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInspectDoctor(doc)}
                      className="px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-md hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high cursor-pointer whitespace-nowrap"
                    >
                      Dossier
                    </button>
                    {doc.status !== 'Verified' && (
                      <button
                        type="button"
                        data-approve-btn
                        onClick={() => onVerifyDoctor(doc.id)}
                        className="px-3 py-1.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Verify profile
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Tenant Audit Events (6 cols) */}
        <div className="lg:col-span-6 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_16px_rgba(26,28,26,0.05)] flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Recent audit trail
            </h2>
            <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              TENANT: SAHYADRI
            </span>
          </div>

          <div
            className="flex flex-col divide-y divide-light-surface-container dark:divide-dark-surface-container-high"
            id="audit-trail-list"
          >
            {recentEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onInspectAudit(ev)}
                className="py-3 flex items-start justify-between gap-gutter-sm text-left hover:bg-light-surface-container-low/70 dark:hover:bg-dark-surface-container/70 -mx-2 px-2 rounded-md transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    {ev.eventType} · {ev.resourceId}
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    Actor: {ev.actorName} ({ev.actorId})
                    {ev.detailSuffix ? ` · ${ev.detailSuffix}` : ''}
                  </p>
                </div>
                <span className="font-mono text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                  {ev.timestamp}
                </span>
              </button>
            ))}
          </div>

          <div className="pt-1 border-t border-light-surface-container dark:border-dark-surface-container-high flex items-center justify-between">
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {auditEvents.length} tamper-resistant events logged
            </span>
            <button
              type="button"
              onClick={onNavigateToAudit}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              Inspect full log
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
