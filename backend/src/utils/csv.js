const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Escapes a single CSV cell per RFC-4180 and neutralizes spreadsheet formula injection.
 */
export function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Serializes audit events into CSV text.
 */
export function serializeAuditEventsCsv(events) {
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
    'Previous Hash',
    'Summary',
  ];

  const rows = events.map((ev) =>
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
      ev.previousHash,
      ev.summary,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [header.map(escapeCsvCell).join(','), ...rows].join('\n');
}
