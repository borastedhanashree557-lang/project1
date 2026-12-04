import assert from 'node:assert/strict';
import test from 'node:test';
import { validateAuditQuery } from '../../src/validators/audit.validator.js';
import { validateLogin } from '../../src/validators/auth.validator.js';
import { validateCreateDepartment } from '../../src/validators/departments.validator.js';
import { validateCreateDoctor } from '../../src/validators/doctors.validator.js';
import { validateUpdateSubscription } from '../../src/validators/subscriptions.validator.js';

test('validateLogin normalizes email and rejects invalid credentials shape', () => {
  const ok = validateLogin({ email: '  Admin@Sahyadri.IN ', password: 'Password123' });
  assert.equal(ok.errors.length, 0);
  assert.equal(ok.data.email, 'admin@sahyadri.in');

  const bad = validateLogin({ email: 'not-an-email', password: '123' });
  assert.equal(bad.errors.length, 2);
});

test('validateCreateDoctor normalizes Dr. and MMC Reg prefixes and validates experience', () => {
  const ok = validateCreateDoctor({
    name: 'Siddharth Paranjape',
    departmentId: 'dept-gen',
    mmcReg: '91420',
    qualification: '',
    experienceYears: 8,
  });
  assert.equal(ok.errors.length, 0);
  assert.equal(ok.data.name, 'Dr. Siddharth Paranjape');
  assert.equal(ok.data.mmcReg, 'MMC Reg #91420');
  assert.equal(ok.data.qualification, 'MBBS, MD');

  const bad = validateCreateDoctor({
    name: 'A',
    departmentId: '',
    mmcReg: '1',
    experienceYears: 99,
  });
  assert.equal(bad.errors.length, 4);
});

test('validateCreateDepartment enforces dailySlotCapacity bounds', () => {
  const bad = validateCreateDepartment({ name: 'Eye', rooms: 'R1', dailySlotCapacity: 2 });
  assert.equal(bad.errors.length, 1);
  assert.equal(bad.errors[0].field, 'dailySlotCapacity');
});

test('validateUpdateSubscription accepts only known plan IDs', () => {
  assert.equal(validateUpdateSubscription({ planId: 'enterprise' }).errors.length, 0);
  assert.equal(validateUpdateSubscription({ planId: 'gold' }).errors.length, 1);
});

test('validateAuditQuery enforces category and pagination bounds', () => {
  const bad = validateAuditQuery({ category: 'Invalid', limit: 999, offset: -1 });
  assert.equal(bad.errors.length, 3);
});
