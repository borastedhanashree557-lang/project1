import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(backendRoot, '.env'), quiet: true });

function parseBoolean(value, fallback) {
  if (typeof value === 'boolean') return value;
  if (value === undefined || value === '') return fallback;
  return String(value).toLowerCase() === 'true';
}

function parsePositiveInt(value, fallback) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : fallback;
}

/**
 * Loads and validates runtime environment configuration.
 * Fails fast in production if critical secrets are missing or weak.
 */
export function loadConfig(overrides = {}) {
  const nodeEnv = overrides.nodeEnv ?? process.env.NODE_ENV ?? 'development';
  const isProd = nodeEnv === 'production';

  const rawSecret = overrides.jwtSecret ?? process.env.JWT_SECRET ?? '';
  if (isProd && rawSecret.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
  }
  const jwtSecret = rawSecret || 'dev-only-medicare-jwt-secret-change-in-prod';

  const rawDbPath = overrides.dbPath ?? process.env.DB_PATH ?? './data/medicare.sqlite';
  const dbPath =
    rawDbPath === ':memory:'
      ? ':memory:'
      : path.isAbsolute(rawDbPath)
        ? rawDbPath
        : path.resolve(backendRoot, rawDbPath);

  const corsOriginsRaw =
    overrides.corsOrigins ?? process.env.CORS_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000';
  const corsOrigins = corsOriginsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv,
    isProd,
    port: parsePositiveInt(overrides.port ?? process.env.PORT, 4000),
    dbPath,
    jwtSecret,
    jwtExpiresInSeconds: parsePositiveInt(
      overrides.jwtExpiresInSeconds ?? process.env.JWT_EXPIRES_IN_SECONDS,
      28800
    ),
    corsOrigins,
    allowDemoReset: parseBoolean(
      overrides.allowDemoReset ?? process.env.ALLOW_DEMO_RESET,
      !isProd
    ),
    seedAdminEmail: (
      overrides.seedAdminEmail ??
      process.env.SEED_ADMIN_EMAIL ??
      'rajendra.sawant@sahyadricare.in'
    ).toLowerCase(),
    seedAdminPassword:
      overrides.seedAdminPassword ??
      process.env.SEED_ADMIN_PASSWORD ??
      (isProd ? '' : 'SahyadriAdmin#2026'),
  };
}
