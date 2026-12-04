import { sendSuccess } from '../utils/http.js';

/**
 * HTTP handlers for clinic health, overview metrics, and demo reset.
 */
export function createClinicController(clinicService) {
  return {
    health(_req, res) {
      const dbOk = clinicService.checkHealth();
      sendSuccess(
        res,
        {
          status: dbOk ? 'ok' : 'degraded',
          database: dbOk ? 'connected' : 'disconnected',
          uptimeSeconds: Math.floor(process.uptime()),
        },
        dbOk ? 200 : 503
      );
    },

    overview(req, res) {
      const data = clinicService.getOverview(req.user.tenantId);
      sendSuccess(res, data, 200);
    },

    resetDemo(req, res) {
      const data = clinicService.resetDemo({ tenantId: req.user.tenantId });
      sendSuccess(res, data, 200);
    },
  };
}
