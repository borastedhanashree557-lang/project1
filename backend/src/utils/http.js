/**
 * Sends a standardized success JSON envelope.
 */
export function sendSuccess(res, data, statusCode = 200, meta = undefined) {
  const payload = { success: true, data };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  res.status(statusCode).json(payload);
}

/**
 * Formats current time for display (`10:38 AM`) and ISO-8601 storage.
 */
export function formatAuditTimestamps(date = new Date()) {
  const timestamp = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return { timestamp, isoTimestamp: date.toISOString() };
}

/**
 * Extracts normalized client IP from Express request.
 */
export function extractClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || '127.0.0.1';
}
