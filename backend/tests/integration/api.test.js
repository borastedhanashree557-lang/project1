import assert from 'node:assert/strict';
import test from 'node:test';
import { startTestServer } from '../fixtures/testApp.js';

test('Health, authentication, and cross-tenant isolation', async (t) => {
  const ctx = await startTestServer();
  t.after(() => ctx.close());

  const health = await ctx.request('/api/v1/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.data.status, 'ok');

  const unauth = await ctx.request('/api/v1/clinic/overview');
  assert.equal(unauth.status, 401);
  assert.equal(unauth.body.code, 'UNAUTHORIZED');

  const badLogin = await ctx.request('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'admin@sahyadri.test', password: 'WrongPassword' },
  });
  assert.equal(badLogin.status, 401);
  assert.equal(badLogin.body.code, 'INVALID_CREDENTIALS');

  const login = await ctx.request('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'admin@sahyadri.test', password: 'TestPassword#2026' },
  });
  assert.equal(login.status, 200);
  assert.ok(login.body.data.token);
  assert.equal(login.body.data.user.tenantId, 'SAHYADRI');
  assert.equal(login.body.data.user.passwordHash, undefined);

  const token = login.body.data.token;
  const me = await ctx.request('/api/v1/auth/me', { token });
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.id, 'ADM-0012');

  // Seed a foreign tenant and verify SAHYADRI admin cannot read or mutate foreign resources
  ctx.seedForeignTenant();
  const foreignDoctor = await ctx.request('/api/v1/doctors/DOC-9901', { token });
  assert.equal(foreignDoctor.status, 404);

  const foreignVerify = await ctx.request('/api/v1/doctors/DOC-9901/verify', {
    method: 'POST',
    token,
  });
  assert.equal(foreignVerify.status, 404);
});

test('Doctor onboarding, atomic verification, clarification, and duplicate guards', async (t) => {
  const ctx = await startTestServer();
  t.after(() => ctx.close());

  const login = await ctx.request('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'admin@sahyadri.test', password: 'TestPassword#2026' },
  });
  const token = login.body.data.token;

  // Verify DOC-1055 (Gynecology) atomically updates doctor, department, overview, and audit chain
  const verifyRes = await ctx.request('/api/v1/doctors/DOC-1055/verify', {
    method: 'POST',
    token,
  });
  assert.equal(verifyRes.status, 200);
  assert.equal(verifyRes.body.data.doctor.status, 'Verified');
  assert.equal(verifyRes.body.data.doctor.verifiedBy, 'Rajendra Sawant (ADM-0012)');
  assert.equal(verifyRes.body.data.department.active, true);
  assert.equal(verifyRes.body.data.department.verifiedDoctorsCount, 1);
  assert.equal(verifyRes.body.data.department.headDoctor, 'Dr. Pallavi Bhosale');
  assert.equal(verifyRes.body.data.auditEvent.eventType, 'DoctorProfileVerified');

  // Re-verifying returns 409 ALREADY_VERIFIED
  const duplicateVerify = await ctx.request('/api/v1/doctors/DOC-1055/verify', {
    method: 'POST',
    token,
  });
  assert.equal(duplicateVerify.status, 409);
  assert.equal(duplicateVerify.body.code, 'ALREADY_VERIFIED');

  // Clarification flow on DOC-1056
  const holdRes = await ctx.request('/api/v1/doctors/DOC-1056/clarification', {
    method: 'POST',
    token,
    body: { note: 'Upload signed MMC renewal receipt' },
  });
  assert.equal(holdRes.status, 200);
  assert.equal(holdRes.body.data.doctor.status, 'ClarificationRequested');
  assert.equal(holdRes.body.data.doctor.notes, 'Upload signed MMC renewal receipt');

  // Onboard a new doctor + reject duplicate MMC registration
  const onboardRes = await ctx.request('/api/v1/doctors', {
    method: 'POST',
    token,
    body: {
      name: 'Siddharth Paranjape',
      departmentId: 'dept-gen',
      mmcReg: '91420',
      qualification: 'MD (General Medicine)',
      experienceYears: 6,
    },
  });
  assert.equal(onboardRes.status, 201);
  assert.equal(onboardRes.body.data.doctor.name, 'Dr. Siddharth Paranjape');
  assert.equal(onboardRes.body.data.doctor.mmcReg, 'MMC Reg #91420');

  const dupMmc = await ctx.request('/api/v1/doctors', {
    method: 'POST',
    token,
    body: {
      name: 'Someone Else',
      departmentId: 'dept-gen',
      mmcReg: '91420',
      experienceYears: 5,
    },
  });
  assert.equal(dupMmc.status, 409);
  assert.equal(dupMmc.body.code, 'DUPLICATE_MMC_REG');

  const overview = await ctx.request('/api/v1/clinic/overview', { token });
  assert.equal(overview.status, 200);
  assert.equal(overview.body.data.metrics.verifiedDoctorsCount, 13);
});

test('Departments CRUD, subscription downgrade guard, audit chain verification, and CSV export', async (t) => {
  const ctx = await startTestServer();
  t.after(() => ctx.close());

  const login = await ctx.request('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'admin@sahyadri.test', password: 'TestPassword#2026' },
  });
  const token = login.body.data.token;

  // Create + duplicate + update department
  const createDept = await ctx.request('/api/v1/departments', {
    method: 'POST',
    token,
    body: { name: 'Ophthalmology', rooms: 'Room 115', dailySlotCapacity: 40 },
  });
  assert.equal(createDept.status, 201);
  const deptId = createDept.body.data.department.id;

  const dupDept = await ctx.request('/api/v1/departments', {
    method: 'POST',
    token,
    body: { name: 'Ophthalmology', rooms: 'Room 116', dailySlotCapacity: 30 },
  });
  assert.equal(dupDept.status, 409);

  const patchDept = await ctx.request(`/api/v1/departments/${deptId}`, {
    method: 'PATCH',
    token,
    body: { rooms: 'Room 115-B', dailySlotCapacity: 55, active: true },
  });
  assert.equal(patchDept.status, 200);
  assert.equal(patchDept.body.data.department.dailySlotCapacity, 55);

  // Downgrade to starter (8 seats) is blocked when 12 verified doctors are active
  const downgrade = await ctx.request('/api/v1/subscriptions/current', {
    method: 'PUT',
    token,
    body: { planId: 'starter' },
  });
  assert.equal(downgrade.status, 422);
  assert.equal(downgrade.body.code, 'DOWNGRADE_BLOCKED');

  // Upgrade to enterprise succeeds
  const upgrade = await ctx.request('/api/v1/subscriptions/current', {
    method: 'PUT',
    token,
    body: { planId: 'enterprise' },
  });
  assert.equal(upgrade.status, 200);
  assert.equal(upgrade.body.data.activePlan.id, 'enterprise');

  // Verify audit hash chain integrity
  const chain = await ctx.request('/api/v1/audit-events/verify-chain', { token });
  assert.equal(chain.status, 200);
  assert.equal(chain.body.data.valid, true);
  assert.ok(chain.body.data.checkedCount >= 8);

  // CSV export returns text/csv and records AuditLogExported
  const csvRes = await ctx.request('/api/v1/audit-events/export', { token });
  assert.equal(csvRes.status, 200);
  assert.match(csvRes.headers.get('content-type'), /text\/csv/);
  assert.match(csvRes.body, /"Audit ID","Event Type"/);

  const eventsAfterExport = await ctx.request('/api/v1/audit-events?limit=5', { token });
  assert.equal(eventsAfterExport.status, 200);
  assert.equal(eventsAfterExport.body.data[0].eventType, 'AuditLogExported');

  // Tampering directly in DB causes verify-chain to detect the exact broken event
  ctx.db
    .prepare("UPDATE audit_events SET summary = 'TAMPERED' WHERE id = 'AUD-9040'")
    .run();
  const brokenChain = await ctx.request('/api/v1/audit-events/verify-chain', { token });
  assert.equal(brokenChain.status, 200);
  assert.equal(brokenChain.body.data.valid, false);
  assert.equal(brokenChain.body.data.brokenEventId, 'AUD-9040');

  // Reset demo restores baseline
  const reset = await ctx.request('/api/v1/clinic/reset-demo', {
    method: 'POST',
    token,
  });
  assert.equal(reset.status, 200);
  const restoredChain = await ctx.request('/api/v1/audit-events/verify-chain', { token });
  assert.equal(restoredChain.body.data.valid, true);
});

test('Validation errors, malformed JSON, 404 routes, demo reset guard, and plan seat cap enforcement', async (t) => {
  const ctx = await startTestServer({ allowDemoReset: false });
  t.after(() => ctx.close());

  const login = await ctx.request('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'admin@sahyadri.test', password: 'TestPassword#2026' },
  });
  const token = login.body.data.token;

  // Unknown route -> 404 NOT_FOUND
  const unknown = await ctx.request('/api/v1/nonexistent', { token });
  assert.equal(unknown.status, 404);
  assert.equal(unknown.body.code, 'NOT_FOUND');

  // Invalid validation payload -> 400 VALIDATION_ERROR
  const badDept = await ctx.request('/api/v1/departments', {
    method: 'POST',
    token,
    body: { name: 'X', rooms: 'R1', dailySlotCapacity: 2 },
  });
  assert.equal(badDept.status, 400);
  assert.equal(badDept.body.code, 'VALIDATION_ERROR');
  assert.ok(Array.isArray(badDept.body.errors) && badDept.body.errors.length >= 2);

  // Malformed JSON -> 400 BAD_REQUEST (tested via raw fetch)
  const rawMalformed = await fetch(`${ctx.baseUrl}/api/v1/departments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: '{invalid-json',
  });
  const malformedBody = await rawMalformed.json();
  assert.equal(rawMalformed.status, 400);
  assert.equal(malformedBody.code, 'BAD_REQUEST');

  // Disabled demo reset -> 403 DEMO_RESET_DISABLED
  const disabledReset = await ctx.request('/api/v1/clinic/reset-demo', {
    method: 'POST',
    token,
  });
  assert.equal(disabledReset.status, 403);
  assert.equal(disabledReset.body.code, 'DEMO_RESET_DISABLED');

  // Enforce PLAN_SEAT_LIMIT_REACHED (422) when verified doctors hit plan.maxDoctors (25 on Pro)
  ctx.db
    .prepare("UPDATE departments SET verified_doctors_count = 17 WHERE tenant_id = 'SAHYADRI' AND id = 'dept-gen'")
    .run();
  const seatCapRes = await ctx.request('/api/v1/doctors/DOC-1055/verify', {
    method: 'POST',
    token,
  });
  assert.equal(seatCapRes.status, 422);
  assert.equal(seatCapRes.body.code, 'PLAN_SEAT_LIMIT_REACHED');
});
