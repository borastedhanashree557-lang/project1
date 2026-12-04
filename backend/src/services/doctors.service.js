import { withTransaction } from '../config/database.js';
import { ERROR_CODES } from '../constants/index.js';
import {
  ConflictError,
  NotFoundError,
  UnprocessableError,
} from '../utils/errors.js';
import { formatAuditTimestamps } from '../utils/http.js';

/**
 * Enforces doctor onboarding, credential verification, seat entitlements, and audit logging.
 */
export function createDoctorsService({
  db,
  doctorsRepository,
  departmentsRepository,
  subscriptionsRepository,
  auditRepository,
}) {
  return {
    listDoctors(tenantId, query) {
      return doctorsRepository.listByTenant(tenantId, query);
    },

    getDoctor(tenantId, doctorId) {
      const doctor = doctorsRepository.findById(tenantId, doctorId);
      if (!doctor) {
        throw new NotFoundError(`Doctor profile ${doctorId} not found.`);
      }
      return doctor;
    },

    onboardDoctor({ tenantId, input, actor, ipAddress }) {
      return withTransaction(db, () => {
        const department = departmentsRepository.findById(tenantId, input.departmentId);
        if (!department) {
          throw new NotFoundError(
            `Department ${input.departmentId} not found.`,
            ERROR_CODES.DEPARTMENT_NOT_FOUND
          );
        }

        const existingMmc = doctorsRepository.findByMmcReg(tenantId, input.mmcReg);
        if (existingMmc) {
          throw new ConflictError(
            `A doctor with ${input.mmcReg} is already registered.`,
            ERROR_CODES.DUPLICATE_MMC_REG
          );
        }

        const newId = doctorsRepository.nextDoctorId(tenantId);
        const { timestamp } = formatAuditTimestamps(new Date());

        const doctor = doctorsRepository.create(tenantId, {
          id: newId,
          name: input.name,
          specialty: department.name,
          departmentId: department.id,
          mmcReg: input.mmcReg,
          qualification: input.qualification,
          experienceYears: input.experienceYears,
          submittedAt: `Today, ${timestamp}`,
          notes: 'Submitted via tenant administrator onboarding desk.',
        });

        const auditEvent = auditRepository.appendEvent({
          tenantId,
          eventType: 'DoctorOnboardingSubmitted',
          resourceId: doctor.id,
          actorName: actor.name,
          actorId: actor.id,
          detailSuffix: doctor.mmcReg,
          category: 'Verification',
          ipAddress,
          summary: `Added ${doctor.name} (${doctor.specialty}) to credential verification queue.`,
        });

        return { doctor, auditEvent };
      });
    },

    verifyDoctor({ tenantId, doctorId, actor, ipAddress }) {
      return withTransaction(db, () => {
        const target = doctorsRepository.findById(tenantId, doctorId);
        if (!target) {
          throw new NotFoundError(`Doctor profile ${doctorId} not found.`);
        }
        if (target.status === 'Verified') {
          throw new ConflictError(
            `Doctor profile ${doctorId} is already verified.`,
            ERROR_CODES.ALREADY_VERIFIED
          );
        }

        const subscription = subscriptionsRepository.getTenantSubscription(tenantId);
        const currentVerified = departmentsRepository.sumVerifiedDoctors(tenantId);
        if (
          subscription?.plan?.maxDoctors !== null &&
          subscription?.plan?.maxDoctors !== undefined &&
          currentVerified >= subscription.plan.maxDoctors
        ) {
          throw new UnprocessableError(
            `Doctor seat limit (${subscription.plan.maxDoctors}) reached for ${subscription.plan.name}. Upgrade plan to verify more clinicians.`,
            ERROR_CODES.PLAN_SEAT_LIMIT_REACHED
          );
        }

        const { timestamp } = formatAuditTimestamps(new Date());
        const doctor = doctorsRepository.markVerified(tenantId, doctorId, {
          verifiedAt: `Today, ${timestamp}`,
          verifiedBy: `${actor.name} (${actor.id})`,
        });

        const department = departmentsRepository.applyDoctorVerification(
          tenantId,
          target.departmentId,
          doctor
        );

        const auditEvent = auditRepository.appendEvent({
          tenantId,
          eventType: 'DoctorProfileVerified',
          resourceId: doctor.id,
          actorName: actor.name,
          actorId: actor.id,
          detailSuffix: doctor.mmcReg,
          category: 'Verification',
          ipAddress,
          summary: `Verified credentials for ${doctor.name} (${doctor.specialty}) under ${doctor.mmcReg}. Assigned to ${doctor.specialty} OPD.`,
        });

        return { doctor, department, auditEvent };
      });
    },

    requestClarification({ tenantId, doctorId, note, actor, ipAddress }) {
      return withTransaction(db, () => {
        const target = doctorsRepository.findById(tenantId, doctorId);
        if (!target) {
          throw new NotFoundError(`Doctor profile ${doctorId} not found.`);
        }
        if (target.status === 'Verified') {
          throw new ConflictError(
            `Verified doctor profile ${doctorId} cannot be placed on hold.`,
            ERROR_CODES.ALREADY_VERIFIED
          );
        }

        const doctor = doctorsRepository.markClarificationRequested(tenantId, doctorId, note);

        const auditEvent = auditRepository.appendEvent({
          tenantId,
          eventType: 'DoctorClarificationRequested',
          resourceId: doctor.id,
          actorName: actor.name,
          actorId: actor.id,
          detailSuffix: 'KYC Hold',
          category: 'Verification',
          ipAddress,
          summary: `Placed ${doctor.name} onboarding on hold: ${note}`,
        });

        return { doctor, auditEvent };
      });
    },
  };
}
