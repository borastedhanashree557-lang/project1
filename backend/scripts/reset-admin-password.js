import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { ROLES } from '../src/constants/index.js';
import { loadConfig } from '../src/config/env.js';
import { hashPassword } from '../src/utils/crypto.js';

export function resetAdminPassword({ dbPath, email, password }) {
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalizedEmail) {
    throw new Error('ADMIN_RESET_EMAIL must be set to the existing administrator email.');
  }
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    throw new Error('ADMIN_RESET_PASSWORD must be between 12 and 128 characters.');
  }
  if (!dbPath || dbPath === ':memory:' || !fs.existsSync(dbPath)) {
    throw new Error('The configured database file does not exist; no password was changed.');
  }

  const db = new DatabaseSync(dbPath);
  try {
    db.exec('PRAGMA busy_timeout = 5000;');
    const user = db
      .prepare(
        `SELECT id FROM users
         WHERE lower(email) = ? AND role = ? AND status = 'ACTIVE'`
      )
      .get(normalizedEmail, ROLES.TENANT_ADMIN);

    if (!user) {
      throw new Error('No active tenant administrator exists for ADMIN_RESET_EMAIL.');
    }

    db.exec('BEGIN IMMEDIATE;');
    try {
      const result = db
        .prepare(
          `UPDATE users
           SET password_hash = ?, updated_at = ?
           WHERE id = ? AND role = ? AND status = 'ACTIVE'`
        )
        .run(hashPassword(password), new Date().toISOString(), user.id, ROLES.TENANT_ADMIN);

      if (result.changes !== 1) {
        throw new Error('Admin account changed during reset; no password was updated.');
      }

      db.exec('COMMIT;');
    } catch (error) {
      try {
        db.exec('ROLLBACK;');
      } catch {
        // Ignore rollback failure when the transaction is already aborted.
      }
      throw error;
    }
  } finally {
    db.close();
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try {
    const config = loadConfig();
    resetAdminPassword({
      dbPath: config.dbPath,
      email: process.env.ADMIN_RESET_EMAIL,
      password: process.env.ADMIN_RESET_PASSWORD,
    });
    console.log('Administrator password reset completed.');
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Administrator password reset failed.');
    process.exitCode = 1;
  }
}
