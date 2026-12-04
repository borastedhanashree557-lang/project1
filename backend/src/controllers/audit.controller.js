import { extractClientIp, sendSuccess } from '../utils/http.js';

/**
 * HTTP handlers for tamper-resistant audit logs, chain verification, and CSV export.
 */
export function createAuditController(auditService) {
  return {
    list(req, res) {
      const { limit, offset } = req.validatedQuery;
      const { events, total } = auditService.listEvents(req.user.tenantId, req.validatedQuery);
      sendSuccess(res, events, 200, { total, limit, offset });
    },

    verifyChain(req, res) {
      const result = auditService.verifyChain(req.user.tenantId);
      sendSuccess(res, result, 200);
    },

    exportCsv(req, res) {
      const { csv, filename, count } = auditService.exportCsv({
        tenantId: req.user.tenantId,
        query: req.validatedQuery,
        actor: req.user,
        ipAddress: extractClientIp(req),
      });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Audit-Export-Count', String(count));
      res.status(200).send(csv);
    },
  };
}
