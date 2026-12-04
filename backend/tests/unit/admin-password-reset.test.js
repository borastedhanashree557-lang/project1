import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../../src/app.js';
import { verifyPassword } from '../../src/utils/crypto.js';
import { resetAdminPassword } from '../../scripts/reset-admin-password.js';

test('resets only the existing active admin password', (t) => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medicare-admin-reset-'));
  const dbPath = path.join(tempDir, 'reset-test.sqlite');
  t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));

  const { db } = createApp(
    {
      nodeEnv: 'test',
      dbPath,
      jwtSecret: 'test-only-secret-at-least-32-characters-long',
      seedAdminEmail: 'admin@example.test',
      seedAdminPassword: 'OldAdminPassword#2026',
    },
    { silentLogger: true }
  );
  db.close();

  resetAdminPassword({
    dbPath,
    email: ' ADMIN@example.test ',
    password: 'NewAdminPassword#2026',
  });

  const verifyDb = new DatabaseSync(dbPath);
  try {
    const user = verifyDb
      .prepare('SELECT password_hash FROM users WHERE email = ?')
      .get('admin@example.test');
    assert.ok(verifyPassword('NewAdminPassword#2026', user.password_hash));
    assert.equal(verifyPassword('OldAdminPassword#2026', user.password_hash), false);
  } finally {
    verifyDb.close();
  }
});

test('does not alter the database when the configured admin is missing', (t) => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medicare-admin-reset-missing-'));
  const dbPath = path.join(tempDir, 'reset-test.sqlite');
  t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));

  const { db } = createApp(
    {
      nodeEnv: 'test',
      dbPath,
      jwtSecret: 'test-only-secret-at-least-32-characters-long',
      seedAdminEmail: 'admin@example.test',
      seedAdminPassword: 'OldAdminPassword#2026',
    },
    { silentLogger: true }
  );
  db.close();

  assert.throws(
    () =>
      resetAdminPassword({
        dbPath,
        email: 'missing@example.test',
        password: 'NewAdminPassword#2026',
      }),
    /No active tenant administrator/
  );
});
