import React, { useEffect, useState } from 'react';
import { SUBSCRIPTION_PLANS } from '../data/initialClinicData';
import { AuditEvent, Department, DoctorProfile, SubscriptionPlan } from '../types/clinic';

/* 1. Audit Event Inspector Modal */
interface AuditInspectorModalProps {
  event: AuditEvent | null;
  onClose: () => void;
}

export const AuditInspectorModal: React.FC<AuditInspectorModalProps> = ({ event, onClose }) => {
  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [event, onClose]);

  if (!event) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {event.id} · TENANT: {event.tenantId}
            </p>
            <h2
              id="audit-modal-title"
              className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
            >
              {event.eventType} · {event.resourceId}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close audit details"
            className="w-9 h-9 rounded-md flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-gutter-lg flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant">
            {event.summary}
          </p>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md text-body-md">
            <div>
              <dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Actor
              </dt>
              <dd className="font-body text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {event.actorName} ({event.actorId})
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Recorded Time
              </dt>
              <dd className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
                {event.timestamp} · {event.isoTimestamp.slice(0, 19).replace('T', ' ')}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Cross-Tenant Isolation
              </dt>
              <dd className="mt-0.5">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                  {event.isolationStatus}
                </span>
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Source IP
              </dt>
              <dd className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
                {event.ipAddress}
              </dd>
            </div>
          </dl>

          <div className="pt-2 border-t border-light-surface-container dark:border-dark-surface-container-high flex flex-col gap-2">
            <div>
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                Event Chain Hash (SHA-256)
              </span>
              <code className="font-mono text-[12px] text-light-primary dark:text-dark-primary break-all">
                {event.sha256Hash}
              </code>
            </div>
            <div>
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                Previous Hash
              </span>
              <code className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant break-all">
                {event.previousHash}
              </code>
            </div>
          </div>
        </div>

        <div className="px-gutter-lg py-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

/* 2. Doctor Credential Review Modal */
interface DoctorReviewModalProps {
  doctor: DoctorProfile | null;
  onClose: () => void;
  onVerify: (doctorId: string) => void;
  onRequestClarification: (doctorId: string, note: string) => void;
}

export const DoctorReviewModal: React.FC<DoctorReviewModalProps> = ({
  doctor,
  onClose,
  onVerify,
  onRequestClarification,
}) => {
  const [holdNote, setHoldNote] = useState('');

  useEffect(() => {
    setHoldNote('');
  }, [doctor]);

  if (!doctor) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {doctor.id} · {doctor.mmcReg}
            </p>
            <h2
              id="doc-modal-title"
              className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
            >
              {doctor.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close credential dossier"
            className="w-9 h-9 rounded-md flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-gutter-lg flex flex-col gap-gutter-md">
          <div className="grid grid-cols-2 gap-gutter-md">
            <div>
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Specialization
              </p>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {doctor.specialty}
              </p>
            </div>
            <div>
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Experience
              </p>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
                {doctor.experienceYears} years clinical practice
              </p>
            </div>
            <div className="col-span-2">
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Qualification
              </p>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {doctor.qualification}
              </p>
            </div>
          </div>

          <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
            <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Submitted Verification Artifacts
            </p>
            <div className="flex flex-wrap gap-3 text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-success">check_circle</span>
                MMC Certificate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-success">check_circle</span>
                Aadhaar / PAN KYC
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-success">check_circle</span>
                Medical Degree
              </span>
            </div>
            {doctor.notes && (
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/50">
                {doctor.notes}
              </p>
            )}
          </div>

          {doctor.status !== 'Verified' && (
            <div>
              <label
                htmlFor="clarification-note"
                className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5"
              >
                Optional remark (required only if requesting clarification)
              </label>
              <input
                id="clarification-note"
                type="text"
                value={holdNote}
                onChange={(e) => setHoldNote(e.target.value)}
                placeholder="e.g., Upload updated MMC renewal receipt"
                className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>
          )}
        </div>

        <div className="px-gutter-lg py-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-end gap-2">
          {doctor.status !== 'Verified' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onRequestClarification(doctor.id, holdNote);
                  onClose();
                }}
                className="px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                Request clarification
              </button>
              <button
                type="button"
                onClick={() => {
                  onVerify(doctor.id);
                  onClose();
                }}
                className="px-4 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container cursor-pointer"
              >
                Verify profile
              </button>
            </>
          )}
          {doctor.status === 'Verified' && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* 3. Onboard New Doctor Modal */
interface OnboardDoctorModalProps {
  open: boolean;
  departments: Department[];
  onClose: () => void;
  onSubmit: (input: {
    name: string;
    specialty: string;
    departmentId: string;
    mmcReg: string;
    qualification: string;
    experienceYears: number;
  }) => void;
}

export const OnboardDoctorModal: React.FC<OnboardDoctorModalProps> = ({
  open,
  departments,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? 'dept-gen');
  const [mmcNumber, setMmcNumber] = useState('');
  const [qualification, setQualification] = useState('');
  const [experienceYears, setExperienceYears] = useState('6');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !mmcNumber.trim()) return;
    const dept = departments.find((d) => d.id === departmentId);
    onSubmit({
      name: name.trim().startsWith('Dr.') ? name.trim() : `Dr. ${name.trim()}`,
      specialty: dept?.name ?? 'General Medicine',
      departmentId,
      mmcReg: mmcNumber.trim().startsWith('MMC') ? mmcNumber.trim() : `MMC Reg #${mmcNumber.trim()}`,
      qualification: qualification.trim() || 'MBBS, MD',
      experienceYears: Math.max(1, Number(experienceYears) || 5),
    });
    setName('');
    setMmcNumber('');
    setQualification('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboard-doc-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
          <h2
            id="onboard-doc-title"
            className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
          >
            Add clinician to verification queue
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-md flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-gutter-lg flex flex-col gap-gutter-md">
          <div>
            <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              Doctor full name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Dr. Siddharth Paranjape"
              className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div>
              <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Department
              </label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                MMC Reg #
              </label>
              <input
                type="text"
                required
                value={mmcNumber}
                onChange={(e) => setMmcNumber(e.target.value)}
                placeholder="91420"
                className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-gutter-md">
            <div className="col-span-2">
              <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Qualification
              </label>
              <input
                type="text"
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                placeholder="MD (General Medicine)"
                className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Exp (yrs)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>
          </div>
        </div>

        <div className="px-gutter-lg py-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container cursor-pointer"
          >
            Submit to queue
          </button>
        </div>
      </form>
    </div>
  );
};

/* 4. Plan Selector Modal */
interface PlanSelectorModalProps {
  open: boolean;
  plans?: SubscriptionPlan[];
  activePlanId: SubscriptionPlan['id'];
  onClose: () => void;
  onSelectPlan: (planId: SubscriptionPlan['id']) => void;
}

export const PlanSelectorModal: React.FC<PlanSelectorModalProps> = ({
  open,
  plans = SUBSCRIPTION_PLANS,
  activePlanId,
  onClose,
  onSelectPlan,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
          <div>
            <h2
              id="plan-modal-title"
              className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Tenant subscription entitlements
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Select a plan for Sahyadri Care Clinic. Changes apply immediately and are logged.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-md flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-gutter-lg grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          {plans.map((plan) => {
            const isCurrent = plan.id === activePlanId;
            return (
              <div
                key={plan.id}
                className={`rounded-lg p-gutter-md border flex flex-col justify-between gap-gutter-md ${
                  isCurrent
                    ? 'border-light-primary dark:border-dark-primary bg-light-surface-variant/40 dark:bg-dark-surface-variant/30'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {plan.name}
                    </h3>
                    {isCurrent && (
                      <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="font-display text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-2">
                    {plan.priceInr}
                    <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {' '}
                      / {plan.billingCycle}
                    </span>
                  </p>

                  <ul className="mt-4 flex flex-col gap-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <li>{plan.maxDoctors ? `Up to ${plan.maxDoctors} doctor accounts` : 'Unlimited doctor accounts'}</li>
                    <li>{plan.patientRecordsLabel}</li>
                    <li className="tabular-nums">{plan.storageGb} GB private report storage</li>
                    <li className="tabular-nums">{plan.retentionDays}-day audit retention</li>
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => {
                    onSelectPlan(plan.id);
                    onClose();
                  }}
                  className={`w-full py-2 px-3 rounded-md font-label text-label-md transition-colors ${
                    isCurrent
                      ? 'bg-light-surface-container text-light-on-surface-variant cursor-default'
                      : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container cursor-pointer'
                  }`}
                >
                  {isCurrent ? 'Current plan' : `Switch to ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
