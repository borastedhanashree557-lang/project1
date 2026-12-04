const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'authorization',
  'secret',
  'jwtsecret',
  'apikey',
]);

function redactValue(value) {
  if (Array.isArray(value)) {
    return value.map(redactValue);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        clean[key] = '[REDACTED]';
      } else {
        clean[key] = redactValue(val);
      }
    }
    return clean;
  }
  return value;
}

/**
 * Structured JSON logger with automatic redaction of sensitive fields.
 */
export function createLogger({ silent = false } = {}) {
  function log(level, message, meta = {}) {
    if (silent) return;
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...redactValue(meta),
    };
    const stream = level === 'error' ? process.stderr : process.stdout;
    stream.write(`${JSON.stringify(entry)}\n`);
  }

  return {
    info: (message, meta) => log('info', message, meta),
    warn: (message, meta) => log('warn', message, meta),
    error: (message, meta) => log('error', message, meta),
  };
}
