import crypto from 'node:crypto';

/**
 * Attaches requestId and emits structured JSON access logs on response finish.
 */
export function createRequestLogger(logger) {
  return function requestLogger(req, res, next) {
    const requestId = crypto.randomUUID();
    const startNs = process.hrtime.bigint();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
      logger.info('http_request', {
        requestId,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
        tenantId: req.user?.tenantId ?? null,
        actorId: req.user?.id ?? null,
      });
    });

    next();
  };
}
