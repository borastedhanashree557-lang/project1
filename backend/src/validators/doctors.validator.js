import { VERIFICATION_STATUSES } from '../constants/index.js';

/**
 * Validates doctor list query filters.
 */
export function validateDoctorQuery(query) {
  const errors = [];
  const rawStatus = typeof query.status === 'string' ? query.status.trim() : 'all';
  const allowed = new Set(['all', 'pending', ...VERIFICATION_STATUSES]);

  if (!allowed.has(rawStatus)) {
    errors.push({
      field: 'status',
      message: 'status must be all, pending, Pending, Verified, or ClarificationRequested.',
    });
  }

  return { data: { status: rawStatus }, errors };
}

/**
 * Validates onboarding payload for POST /api/v1/doctors.
 */
export function validateCreateDoctor(body) {
  const errors = [];
  const rawName = typeof body.name === 'string' ? body.name.trim() : '';
  const departmentId = typeof body.departmentId === 'string' ? body.departmentId.trim() : '';
  const rawMmc = typeof body.mmcReg === 'string' ? body.mmcReg.trim() : '';
  const rawQualification = typeof body.qualification === 'string' ? body.qualification.trim() : '';
  const experienceYears = Number(body.experienceYears);

  if (rawName.length < 2 || rawName.length > 120) {
    errors.push({ field: 'name', message: 'Doctor name must be 2–120 characters.' });
  }
  if (departmentId.length < 2 || departmentId.length > 64) {
    errors.push({ field: 'departmentId', message: 'Valid departmentId is required.' });
  }
  if (rawMmc.length < 3 || rawMmc.length > 64) {
    errors.push({ field: 'mmcReg', message: 'MMC registration number must be 3–64 characters.' });
  }
  if (rawQualification.length > 160) {
    errors.push({ field: 'qualification', message: 'Qualification must be at most 160 characters.' });
  }
  if (!Number.isInteger(experienceYears) || experienceYears < 1 || experienceYears > 60) {
    errors.push({
      field: 'experienceYears',
      message: 'experienceYears must be an integer between 1 and 60.',
    });
  }

  const name = rawName.startsWith('Dr.') ? rawName : `Dr. ${rawName}`;
  const mmcReg = rawMmc.startsWith('MMC') ? rawMmc : `MMC Reg #${rawMmc}`;

  return {
    data: {
      name,
      departmentId,
      mmcReg,
      qualification: rawQualification || 'MBBS, MD',
      experienceYears,
    },
    errors,
  };
}

/**
 * Validates clarification hold payload.
 */
export function validateClarification(body) {
  const errors = [];
  const note = typeof body.note === 'string' ? body.note.trim() : '';

  if (body.note !== undefined && typeof body.note !== 'string') {
    errors.push({ field: 'note', message: 'note must be a string.' });
  } else if (note.length > 500) {
    errors.push({ field: 'note', message: 'note must be at most 500 characters.' });
  }

  return {
    data: { note: note || 'Additional MMC registration document requested.' },
    errors,
  };
}
