import { ERROR_CODES } from '../constants/index.js';
import { signJwt, verifyPassword } from '../utils/crypto.js';
import { UnauthorizedError } from '../utils/errors.js';

/**
 * Handles credential verification, JWT issuance, and login audit events.
 */
export function createAuthService({ config, authRepository, auditRepository }) {
  return {
    login({ email, password, ipAddress }) {
      const user = authRepository.findByEmail(email);
      if (!user || user.status !== 'ACTIVE' || !verifyPassword(password, user.passwordHash)) {
        throw new UnauthorizedError('Invalid email or password.', ERROR_CODES.INVALID_CREDENTIALS);
      }

      const token = signJwt(
        {
          sub: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          tenantId: user.tenantId,
        },
        config.jwtSecret,
        config.jwtExpiresInSeconds
      );

      auditRepository.appendEvent({
        tenantId: user.tenantId,
        eventType: 'AdminLoggedIn',
        resourceId: user.id,
        actorName: user.name,
        actorId: user.id,
        detailSuffix: 'JWT Session',
        category: 'Security',
        ipAddress,
        summary: `Tenant administrator ${user.name} (${user.id}) authenticated for ${user.tenantName}.`,
      });

      return {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId,
          tenantName: user.tenantName,
        },
      };
    },

    getProfile(userId) {
      const user = authRepository.findActiveUserById(userId);
      if (!user) {
        throw new UnauthorizedError('Authenticated user not found.');
      }
      return user;
    },
  };
}
