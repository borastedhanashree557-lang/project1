import { verifyJwt } from '../utils/crypto.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

/**
 * Verifies Bearer JWT token and hydrates req.user from authoritative DB record.
 */
export function createAuthMiddleware(config, authRepository) {
  return function authenticate(req, _res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new UnauthorizedError('Missing or invalid Authorization header.'));
    }

    const token = authHeader.slice('Bearer '.length).trim();
    let payload;
    try {
      payload = verifyJwt(token, config.jwtSecret);
    } catch {
      return next(new UnauthorizedError('Invalid or expired authentication token.'));
    }

    const user = authRepository.findActiveUserById(payload.sub);
    if (!user || user.tenantId !== payload.tenantId) {
      return next(new UnauthorizedError('Authenticated user is no longer active.'));
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: user.tenantId,
    };
    return next();
  };
}

/**
 * Enforces role-based authorization on protected routes.
 */
export function authorizeRoles(...allowedRoles) {
  const allowed = new Set(allowedRoles);
  return function requireRole(req, _res, next) {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (!allowed.has(req.user.role)) {
      return next(new ForbiddenError('You do not have permission to perform this action.'));
    }
    return next();
  };
}
