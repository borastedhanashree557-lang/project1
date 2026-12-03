import React, { useMemo, useState } from 'react';
import { AuditCategory, AuditEvent, SubscriptionPlan } from '../types/clinic';

interface AuditPlanPanelProps {
  activePlan: SubscriptionPlan;
  verifiedDoctorsCount: number;
  auditEvents: AuditEvent[];
  onInspectAudit: (event: AuditEvent) => void;
  onOpenPlanModal: () => void;
  onExportAuditCsv: (count: number) => void;
}

const CATEGORIES: ('All' | AuditCategory)[] = [
  'All',
  'Clinical',
  'Verification',
  'Patient',
  'Governance',
  'Security',
];

export const AuditPlanPanel: React.FC<AuditPlanPanelProps> = ({
  activePlan,
  verifiedDoctorsCount,
  auditEvents,
  onInspectAudit,
  onOpenPlanModal,
  onExportAuditCsv,
}) => {
  const [category, setCategory] = useState<'All' | AuditCategory>('All');
  const [search, setSearch] = useState('');

  const filteredEvents = useMemo(() => {
    return auditEvents.filter((ev) => {
      const matchesCat = category === 'All' || ev.category === category;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        ev.eventType.toLowerCase().includes(q) ||
        ev.resourceId.toLowerCase().includes(q) ||
        ev.actorName.toLowerCase().includes(q) ||
        ev.actorId.toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [auditEvents, category, search]);

  const handleDownloadCsv = () => {
    const header = [
      'Audit ID',
      'Event Type',
      'Resource ID',
      'Category',
      'Actor Name',
      'Actor ID',
      'Tenant',
      'Isolation Status',
      'Timestamp',
      'SHA-256 Hash',
    ];
    const rows = filteredEvents.map((ev) =>
      [
        ev.id,
        ev.eventType,
        ev.resourceId,
        ev.category,
        ev.actorName,
        ev.actorId,
        ev.tenantId,
        ev.isolationStatus,
        ev.isoTimestamp,
        ev.sha256Hash,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',')
    );
    const csvContent = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sahyadri-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onExportAuditCsv(filteredEvents.length);
  };

  const seatPct = activePlan.maxDoctors
    ? Math.min(100, Math.round((verifiedDoctorsCount / activePlan.maxDoctors) * 100))
    : 18;

  return (
    <section id="adm-panel-audit" className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
          Subscription &amp; security governance
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
          {activePlan.name} plan entitlements and tamper-resistant operational logs.
        </p>
      </div>

      {/* Active Plan Banner Card */}
      <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_16px_rgba(26,28,26,0.05)] flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md">
              Active Plan
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mt-2">
              {activePlan.name} · {activePlan.priceInr} / {activePlan.billingCycle}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              {activePlan.summary}
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Renews {activePlan.renewsOn}
            </span>
            <button
              type="button"
              onClick={onOpenPlanModal}
              className="px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer whitespace-nowrap"
            >
              Manage plan
            </button>
          </div>
        </div>

        {/* Entitlement Usage Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md pt-gutter-md border-t border-light-surface-container dark:border-dark-surface-container-high">
          <div>
            <div className="flex items-center justify-between font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>Doctor seats</span>
              <span className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {verifiedDoctorsCount} / {activePlan.maxDoctors ?? '∞'}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all"
                style={{ width: `${seatPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>Encrypted storage</span>
              <span className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                18.4 / {activePlan.storageGb} GB
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
                style={{ width: `${Math.min(100, Math.round((18.4 / activePlan.storageGb) * 100))}%` }}
              />
            </div>
          </div>

          <div>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Patient records
            </p>
            <p className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-1">
              1,482 active · {activePlan.id === 'starter' ? '1,000 cap' : 'Unlimited'}
            </p>
          </div>

          <div>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Immutable audit retention
            </p>
            <p className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-1">
              {activePlan.retentionDays} days · SHA-256 chained
            </p>
          </div>
        </div>
      </article>

      {/* Full Tamper-Resistant Audit Explorer */}
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_16px_rgba(26,28,26,0.05)] flex flex-col gap-gutter-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Tamper-resistant operational logs
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Click any record to verify cryptographic chain hashes and tenant isolation status.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <span
                className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search event, actor, or ID..."
                aria-label="Search audit events"
                className="pl-9 pr-3 py-1.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="px-3.5 py-1.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                download
              </span>
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-md font-label text-label-md transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-primary dark:text-dark-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Log Table */}
        {filteredEvents.length === 0 ? (
          <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container text-center">
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              No matching audit events
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Clear the search query or select a different event category.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-md">
                  <th className="py-2.5 pr-4 font-semibold">Event &amp; Resource</th>
                  <th className="py-2.5 pr-4 font-semibold">Category</th>
                  <th className="py-2.5 pr-4 font-semibold">Actor</th>
                  <th className="py-2.5 pr-4 font-semibold">Isolation</th>
                  <th className="py-2.5 text-right font-semibold">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-surface-container dark:divide-dark-surface-container-high">
                {filteredEvents.map((ev) => (
                  <tr
                    key={ev.id}
                    onClick={() => onInspectAudit(ev)}
                    className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
                  >
                    <td className="py-3 pr-4">
                      <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        {ev.eventType} · {ev.resourceId}
                      </p>
                      <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {ev.id} · #{ev.sha256Hash.slice(0, 10)}
                      </p>
                    </td>
                    <td className="py-3 pr-4 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      {ev.category}
                    </td>
                    <td className="py-3 pr-4 font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {ev.actorName}{' '}
                      <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        ({ev.actorId})
                      </span>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                        {ev.isolationStatus}
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                      {ev.timestamp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
