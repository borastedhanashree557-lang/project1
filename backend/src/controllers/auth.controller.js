import { extractClientIp, sendSuccess } from '../utils/http.js';

/**
 * HTTP handlers for authentication endpoints.
 */
export function createAuthController(authService) {
  return {
    login(req, res) {
      const result = authService.login({
        email: req.body.email,
        password: req.body.password,
        ipAddress: extractClientIp(req),
      });
      sendSuccess(res, result, 200);
    },

    me(req, res) {
      const user = authService.getProfile(req.user.id);
      sendSuccess(res, { user }, 200);
    },

    logout(_req, res) {
      sendSuccess(res, { loggedOut: true }, 200);
    },
  };
}
