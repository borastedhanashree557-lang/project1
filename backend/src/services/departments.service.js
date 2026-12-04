import crypto from 'node:crypto';
import { withTransaction } from '../config/database.js';
import { ERROR_CODES } from '../constants/index.js';
import { ConflictError, NotFoundError } from '../utils/errors.js';

/**
 * Manages clinic departments, room/slot capacity allocations, and governance audit logs.
 */
export function createDepartmentsService({ db, departmentsRepository, auditRepository }) {
  return {
    listDepartments(tenantId, query) {
      return departmentsRepository.listByTenant(tenantId, query);
    },

    createDepartment({ tenantId, input, actor, ipAddress }) {
      return withTransaction(db, () => {
        const existing = departmentsRepository.findByName(tenantId, input.name);
        if (existing) {
          throw new ConflictError(
            `Department "${input.name}" already exists.`,
            ERROR_CODES.DUPLICATE_DEPARTMENT
          );
        }

        const id = `dept-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
        const department = departmentsRepository.create(tenantId, {
          id,
          ...input,
        });

        const auditEvent = auditRepository.appendEvent({
          tenantId,
          eventType: 'DepartmentCreated',
          resourceId: department.id.toUpperCase(),
          actorName: actor.name,
          actorId: actor.id,
          detailSuffix: department.rooms,
          category: 'Governance',
          ipAddress,
          summary: `Created department "${department.name}" allocated to ${department.rooms} with ${department.dailySlotCapacity} daily OPD slots.`,
        });

        return { department, auditEvent };
      });
    },

    updateDepartment({ tenantId, departmentId, updates, actor, ipAddress }) {
      return withTransaction(db, () => {
        const existing = departmentsRepository.findById(tenantId, departmentId);
        if (!existing) {
          throw new NotFoundError(`Department ${departmentId} not found.`);
        }

        const department = departmentsRepository.updateAllocation(tenantId, departmentId, updates);

        const auditEvent = auditRepository.appendEvent({
          tenantId,
          eventType: 'DepartmentUpdated',
          resourceId: department.name.replace(/\s+/g, '-').toUpperCase(),
          actorName: actor.name,
          actorId: actor.id,
          detailSuffix: department.rooms,
          category: 'Governance',
          ipAddress,
          summary: `Updated ${department.name} allocation (${department.rooms}, ${department.dailySlotCapacity} slots/day, ${department.active ? 'Active' : 'Paused'}).`,
        });

        return { department, auditEvent };
      });
    },
  };
}
