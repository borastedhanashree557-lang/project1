import { ERROR_CODES } from '../constants/index.js';
import { AppError } from '../utils/errors.js';

/**
 * Handles unknown routes with a consistent 404 JSON envelope.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
    code: ERROR_CODES.NOT_FOUND,
  });
}

/**
 * Centralized Express error handler. Suppresses stack traces in production.
 */
export function createErrorHandler(config, logger) {
  return function errorHandler(err, req, res, _next) {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({
        success: false,
        message: 'Malformed JSON request body.',
        code: ERROR_CODES.BAD_REQUEST,
      });
    }

    if (err instanceof AppError) {
      const payload = {
        success: false,
        message: err.message,
        code: err.code,
      };
      if (err.errors && err.errors.length > 0) {
        payload.errors = err.errors;
      }
      return res.status(err.statusCode).json(payload);
    }

    logger.error('unhandled_error', {
      requestId: req.requestId ?? null,
      method: req.method,
      path: req.originalUrl,
      errorMessage: err?.message ?? 'Unknown error',
      stack: config.isProd ? undefined : err?.stack,
    });

    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
      code: ERROR_CODES.INTERNAL_ERROR,
    });
  };
}
