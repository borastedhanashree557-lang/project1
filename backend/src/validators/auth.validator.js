const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates login request body.
 */
export function validateLogin(body) {
  const errors = [];
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || email.length > 120 || !EMAIL_RE.test(email)) {
    errors.push({ field: 'email', message: 'Valid email address is required (max 120 chars).' });
  }
  if (!password || password.length < 6 || password.length > 128) {
    errors.push({ field: 'password', message: 'Password must be between 6 and 128 characters.' });
  }

  return { data: { email, password }, errors };
}
