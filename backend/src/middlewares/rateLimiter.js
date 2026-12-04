import { ERROR_CODES } from '../constants/index.js';

/**
 * Creates a lightweight fixed-window in-memory rate limiter keyed by IP.
 */
export function createRateLimiter({ windowMs = 15 * 60 * 1000, maxRequests = 200 } = {}) {
  const hits = new Map();

  return function rateLimiter(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const record = hits.get(key);

    if (!record || record.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    record.count += 1;
    if (record.count > maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        success: false,
        message: 'Too many requests, please retry later.',
        code: ERROR_CODES.RATE_LIMITED,
      });
    }

    return next();
  };
}
