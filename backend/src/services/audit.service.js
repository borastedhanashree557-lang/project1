import { withTransaction } from '../config/database.js';
import { serializeAuditEventsCsv } from '../utils/csv.js';
import { computeAuditEventHash } from '../utils/crypto.js';

/**
 * Provides audit log querying, SHA-256 chain verification, and CSV export.
 */
export function createAuditService({ db, auditRepository }) {
  return {
    listEvents(tenantId, query) {
      return auditRepository.listByTenant(tenantId, query);
    },

    verifyChain(tenantId) {
      const events = auditRepository.listChronologicalForVerification(tenantId);
      let expectedPrev = '0'.repeat(64);

      for (const ev of events) {
        if (ev.previousHash !== expectedPrev) {
          return { valid: false, checkedCount: events.length, brokenEventId: ev.id };
        }

        const recomputed = computeAuditEventHash({
          id: ev.id,
          tenantId: ev.tenantId,
          eventType: ev.eventType,
          resourceId: ev.resourceId,
          actorId: ev.actorId,
          category: ev.category,
          isoTimestamp: ev.isoTimestamp,
          summary: ev.summary,
          previousHash: ev.previousHash,
        });

        if (ev.sha256Hash !== recomputed) {
          return { valid: false, checkedCount: events.length, brokenEventId: ev.id };
        }

        expectedPrev = ev.sha256Hash;
      }

      return { valid: true, checkedCount: events.length, brokenEventId: null };
    },

    exportCsv({ tenantId, query, actor, ipAddress }) {
      return withTransaction(db, () => {
        const events = auditRepository.listAllMatching(tenantId, query);
        const csv = serializeAuditEventsCsv(events);
        const filename = `${tenantId.toLowerCase()}-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;

        const auditEvent = auditRepository.appendEvent({
          tenantId,
          eventType: 'AuditLogExported',
          resourceId: `CSV-${events.length}ROWS`,
          actorName: actor.name,
          actorId: actor.id,
          detailSuffix: 'SHA-256 Verified',
          category: 'Security',
          ipAddress,
          summary: `Exported ${events.length} tamper-resistant audit records in CSV format for regulatory compliance review.`,
        });

        return { csv, filename, count: events.length, auditEvent };
      });
    },
  };
}
