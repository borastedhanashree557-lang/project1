import { ERROR_CODES } from '../constants/index.js';

/**
 * Base operational HTTP error mapped to a standardized API error envelope.
 */
export class AppError extends Error {
  constructor(statusCode, code, message, errors = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', errors = []) {
    super(400, ERROR_CODES.VALIDATION_ERROR, message, errors);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required', code = ERROR_CODES.UNAUTHORIZED) {
    super(401, code, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Insufficient permissions', code = ERROR_CODES.FORBIDDEN) {
    super(403, code, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found', code = ERROR_CODES.NOT_FOUND) {
    super(404, code, message);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict', code = ERROR_CODES.CONFLICT) {
    super(409, code, message);
  }
}

export class UnprocessableError extends AppError {
  constructor(message = 'Business rule violation', code = ERROR_CODES.VALIDATION_ERROR) {
    super(422, code, message);
  }
}
