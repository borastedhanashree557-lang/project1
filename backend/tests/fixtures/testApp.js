import { createApp } from '../../src/app.js';
import { ROLES } from '../../src/constants/index.js';
import { hashPassword } from '../../src/utils/crypto.js';

/**
 * Starts an isolated in-memory Express server on an ephemeral port for integration tests.
 */
export async function startTestServer(configOverrides = {}) {
  const { app, db, config } = createApp(
    {
      nodeEnv: 'test',
      dbPath: ':memory:',
      jwtSecret: 'test-only-secret-at-least-32-characters-long',
      seedAdminEmail: 'admin@sahyadri.test',
      seedAdminPassword: 'TestPassword#2026',
      allowDemoReset: true,
      ...configOverrides,
    },
    { silentLogger: true }
  );

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  async function request(path, { method = 'GET', token, body } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const contentType = res.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await res.json() : await res.text();
    return { status: res.status, headers: res.headers, body: payload };
  }

  function seedForeignTenant() {
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO tenants (
        id, name, active_plan_id, registered_patients_count, monthly_appointments_count,
        slot_completion_pct, encrypted_storage_used_gb, created_at, updated_at
      ) VALUES ('RUBY', 'Ruby Hall Clinic', 'starter', 200, 90, 95.0, 4.0, ?, ?)`
    ).run(now, now);

    db.prepare(
      `INSERT INTO users (id, tenant_id, email, name, role, password_hash, status, created_at, updated_at)
       VALUES ('ADM-9999', 'RUBY', 'admin@ruby.test', 'Ruby Admin', ?, ?, 'ACTIVE', ?, ?)`
    ).run(ROLES.TENANT_ADMIN, hashPassword('RubyPassword#2026'), now, now);

    db.prepare(
      `INSERT INTO departments (
        id, tenant_id, name, rooms, verified_doctors_count, daily_slot_capacity,
        utilization_pct, head_doctor, active, created_at, updated_at
      ) VALUES ('dept-ruby-1', 'RUBY', 'Neurology', 'Room 301', 1, 20, 50, 'Dr. Ruby', 1, ?, ?)`
    ).run(now, now);

    db.prepare(
      `INSERT INTO doctors (
        id, tenant_id, name, specialty, department_id, mmc_reg, qualification,
        experience_years, submitted_at, status, created_at, updated_at
      ) VALUES ('DOC-9901', 'RUBY', 'Dr. Foreign', 'Neurology', 'dept-ruby-1', 'MMC Reg #77777', 'DM', 10, 'Today', 'Pending', ?, ?)`
    ).run(now, now);
  }

  async function close() {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }

  return { db, config, baseUrl, request, seedForeignTenant, close };
}
