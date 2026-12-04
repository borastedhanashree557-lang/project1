import { computeAuditEventHash } from '../utils/crypto.js';
import { formatAuditTimestamps } from '../utils/http.js';

function mapAuditRow(row) {
  return {
    id: row.id,
    eventType: row.event_type,
    resourceId: row.resource_id,
    actorName: row.actor_name,
    actorId: row.actor_id,
    ...(row.detail_suffix ? { detailSuffix: row.detail_suffix } : {}),
    category: row.category,
    timestamp: row.timestamp,
    isoTimestamp: row.iso_timestamp,
    ipAddress: row.ip_address,
    tenantId: row.tenant_id,
    isolationStatus: row.isolation_status,
    sha256Hash: row.sha256_hash,
    previousHash: row.previous_hash,
    summary: row.summary,
  };
}

function buildFilterSql(tenantId, { category = 'All', search = '' }) {
  const clauses = ['tenant_id = ?'];
  const params = [tenantId];

  if (category && category !== 'All') {
    clauses.push('category = ?');
    params.push(category);
  }

  if (search) {
    const pattern = `%${search.toLowerCase()}%`;
    clauses.push(
      `(LOWER(event_type) LIKE ? OR LOWER(resource_id) LIKE ? OR LOWER(actor_name) LIKE ? OR LOWER(actor_id) LIKE ? OR LOWER(summary) LIKE ?)`
    );
    params.push(pattern, pattern, pattern, pattern, pattern);
  }

  return { whereSql: clauses.join(' AND '), params };
}

/**
 * Append-only data access for tamper-resistant hash-chained audit events.
 */
export function createAuditRepository(db) {
  return {
    appendEvent({
      tenantId,
      eventType,
      resourceId,
      actorName,
      actorId,
      detailSuffix = null,
      category,
      ipAddress = '127.0.0.1',
      isolationStatus = 'Enforced',
      summary,
    }) {
      const latest = db
        .prepare(
          `SELECT sha256_hash, COUNT(*) OVER () AS total_count
           FROM audit_events
           WHERE tenant_id = ?
           ORDER BY seq DESC
           LIMIT 1`
        )
        .get(tenantId);

      const totalRow = db
        .prepare('SELECT COUNT(*) AS count FROM audit_events WHERE tenant_id = ?')
        .get(tenantId);

      const previousHash = latest?.sha256_hash ?? '0'.repeat(64);
      const id = `AUD-${9038 + Number(totalRow?.count ?? 0)}`;
      const { timestamp, isoTimestamp } = formatAuditTimestamps(new Date());

      const sha256Hash = computeAuditEventHash({
        id,
        tenantId,
        eventType,
        resourceId,
        actorId,
        category,
        isoTimestamp,
        summary,
        previousHash,
      });

      db.prepare(
        `INSERT INTO audit_events (
          id, tenant_id, event_type, resource_id, actor_name, actor_id, detail_suffix,
          category, timestamp, iso_timestamp, ip_address, isolation_status,
          sha256_hash, previous_hash, summary
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        tenantId,
        eventType,
        resourceId,
        actorName,
        actorId,
        detailSuffix,
        category,
        timestamp,
        isoTimestamp,
        ipAddress,
        isolationStatus,
        sha256Hash,
        previousHash,
        summary
      );

      return {
        id,
        eventType,
        resourceId,
        actorName,
        actorId,
        ...(detailSuffix ? { detailSuffix } : {}),
        category,
        timestamp,
        isoTimestamp,
        ipAddress,
        tenantId,
        isolationStatus,
        sha256Hash,
        previousHash,
        summary,
      };
    },

    listByTenant(tenantId, { category = 'All', search = '', limit = 100, offset = 0 } = {}) {
      const { whereSql, params } = buildFilterSql(tenantId, { category, search });

      const countRow = db
        .prepare(`SELECT COUNT(*) AS total FROM audit_events WHERE ${whereSql}`)
        .get(...params);

      const rows = db
        .prepare(
          `SELECT * FROM audit_events
           WHERE ${whereSql}
           ORDER BY seq DESC
           LIMIT ? OFFSET ?`
        )
        .all(...params, limit, offset);

      return {
        events: rows.map(mapAuditRow),
        total: Number(countRow?.total ?? 0),
      };
    },

    listAllMatching(tenantId, { category = 'All', search = '' } = {}) {
      const { whereSql, params } = buildFilterSql(tenantId, { category, search });
      const rows = db
        .prepare(`SELECT * FROM audit_events WHERE ${whereSql} ORDER BY seq DESC`)
        .all(...params);
      return rows.map(mapAuditRow);
    },

    listChronologicalForVerification(tenantId) {
      return db
        .prepare('SELECT * FROM audit_events WHERE tenant_id = ? ORDER BY seq ASC')
        .all(tenantId)
        .map(mapAuditRow);
    },
  };
}
