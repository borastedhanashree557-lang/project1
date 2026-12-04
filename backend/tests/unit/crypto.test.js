import assert from 'node:assert/strict';
import test from 'node:test';
import { escapeCsvCell } from '../../src/utils/csv.js';
import {
  computeAuditEventHash,
  hashPassword,
  signJwt,
  verifyJwt,
  verifyPassword,
} from '../../src/utils/crypto.js';

test('hashPassword and verifyPassword use salted scrypt and reject mismatches', () => {
  const hash1 = hashPassword('CorrectHorseBatteryStaple');
  const hash2 = hashPassword('CorrectHorseBatteryStaple');

  assert.notEqual(hash1, hash2);
  assert.equal(verifyPassword('CorrectHorseBatteryStaple', hash1), true);
  assert.equal(verifyPassword('WrongPassword', hash1), false);
  assert.equal(verifyPassword('anything', 'invalid-hash-format'), false);
});

test('signJwt and verifyJwt validate signatures and expiration', () => {
  const secret = 'unit-test-secret-with-enough-entropy-12345';
  const token = signJwt({ sub: 'ADM-0012', tenantId: 'SAHYADRI', role: 'TENANT_ADMIN' }, secret, 60);
  const payload = verifyJwt(token, secret);

  assert.equal(payload.sub, 'ADM-0012');
  assert.equal(payload.tenantId, 'SAHYADRI');

  const tampered = `${token.slice(0, -4)}xxxx`;
  assert.throws(() => verifyJwt(tampered, secret));

  const expired = signJwt({ sub: 'ADM-0012' }, secret, -5);
  assert.throws(() => verifyJwt(expired, secret), /expired/i);
});

test('computeAuditEventHash is deterministic and sensitive to field or link tampering', () => {
  const base = {
    id: 'AUD-9043',
    tenantId: 'SAHYADRI',
    eventType: 'DoctorProfileVerified',
    resourceId: 'DOC-1055',
    actorId: 'ADM-0012',
    category: 'Verification',
    isoTimestamp: '2026-12-04T10:00:00.000Z',
    summary: 'Verified Dr. Pallavi Bhosale',
    previousHash: 'a'.repeat(64),
  };

  const h1 = computeAuditEventHash(base);
  const h2 = computeAuditEventHash({ ...base });
  const hTampered = computeAuditEventHash({ ...base, summary: 'Tampered summary' });

  assert.equal(h1, h2);
  assert.equal(h1.length, 64);
  assert.notEqual(h1, hTampered);
});

test('escapeCsvCell neutralizes spreadsheet formula prefixes', () => {
  assert.equal(escapeCsvCell('=CMD()'), `"'=CMD()"`);
  assert.equal(escapeCsvCell('+1+1'), `"'+1+1"`);
  assert.equal(escapeCsvCell('-100'), `"'-100"`);
  assert.equal(escapeCsvCell('@SUM(A1)'), `"'@SUM(A1)"`);
  assert.equal(escapeCsvCell('Dr. "Ananya"'), `"Dr. ""Ananya"""`);
});
