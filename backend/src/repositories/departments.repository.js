/**
 * Data access for clinic departments and assigned clinicians, scoped by tenant.
 */
export function createDepartmentsRepository(db) {
  function attachClinicians(tenantId, deptRows) {
    if (deptRows.length === 0) return [];
    const clinicians = db
      .prepare(
        `SELECT id, department_id, name, mmc_reg, shift
         FROM department_clinicians
         WHERE tenant_id = ?
         ORDER BY rowid ASC`
      )
      .all(tenantId);

    const byDept = new Map();
    for (const c of clinicians) {
      if (!byDept.has(c.department_id)) byDept.set(c.department_id, []);
      byDept.get(c.department_id).push({
        id: c.id,
        name: c.name,
        mmcReg: c.mmc_reg,
        shift: c.shift,
      });
    }

    return deptRows.map((row) => ({
      id: row.id,
      name: row.name,
      rooms: row.rooms,
      verifiedDoctorsCount: row.verified_doctors_count,
      dailySlotCapacity: row.daily_slot_capacity,
      utilizationPct: row.utilization_pct,
      headDoctor: row.head_doctor,
      active: Boolean(row.active),
      leadClinicians: byDept.get(row.id) ?? [],
    }));
  }

  return {
    listByTenant(tenantId, { search = '', status = 'all' } = {}) {
      const clauses = ['tenant_id = ?'];
      const params = [tenantId];

      if (status === 'active') {
        clauses.push('active = 1');
      } else if (status === 'pending') {
        clauses.push('active = 0');
      }

      if (search) {
        const pattern = `%${search.toLowerCase()}%`;
        clauses.push(
          `(LOWER(name) LIKE ? OR LOWER(rooms) LIKE ? OR LOWER(head_doctor) LIKE ?)`
        );
        params.push(pattern, pattern, pattern);
      }

      const rows = db
        .prepare(`SELECT * FROM departments WHERE ${clauses.join(' AND ')} ORDER BY rowid ASC`)
        .all(...params);
      return attachClinicians(tenantId, rows);
    },

    findById(tenantId, departmentId) {
      const row = db
        .prepare('SELECT * FROM departments WHERE tenant_id = ? AND id = ?')
        .get(tenantId, departmentId);
      if (!row) return null;
      return attachClinicians(tenantId, [row])[0];
    },

    findByName(tenantId, name) {
      const row = db
        .prepare('SELECT * FROM departments WHERE tenant_id = ? AND LOWER(name) = LOWER(?)')
        .get(tenantId, name);
      if (!row) return null;
      return attachClinicians(tenantId, [row])[0];
    },

    create(tenantId, { id, name, rooms, dailySlotCapacity, headDoctor }) {
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO departments (
          id, tenant_id, name, rooms, verified_doctors_count, daily_slot_capacity,
          utilization_pct, head_doctor, active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 0, ?, 0, ?, 1, ?, ?)`
      ).run(id, tenantId, name, rooms, dailySlotCapacity, headDoctor, now, now);

      return this.findById(tenantId, id);
    },

    updateAllocation(tenantId, departmentId, { rooms, dailySlotCapacity, active }) {
      const now = new Date().toISOString();
      db.prepare(
        `UPDATE departments
         SET rooms = ?, daily_slot_capacity = ?, active = ?, updated_at = ?
         WHERE tenant_id = ? AND id = ?`
      ).run(rooms, dailySlotCapacity, active ? 1 : 0, now, tenantId, departmentId);

      return this.findById(tenantId, departmentId);
    },

    applyDoctorVerification(tenantId, departmentId, doctor) {
      const dept = this.findById(tenantId, departmentId);
      if (!dept) return null;

      const now = new Date().toISOString();
      const nextUtilization = dept.utilizationPct === 0 ? 64 : dept.utilizationPct;
      const nextHead =
        dept.headDoctor === 'Pending onboarding' || dept.headDoctor === 'Pending assignment'
          ? doctor.name
          : dept.headDoctor;

      db.prepare(
        `UPDATE departments
         SET active = 1,
             verified_doctors_count = verified_doctors_count + 1,
             utilization_pct = ?,
             head_doctor = ?,
             updated_at = ?
         WHERE tenant_id = ? AND id = ?`
      ).run(nextUtilization, nextHead, now, tenantId, departmentId);

      db.prepare(
        `INSERT OR IGNORE INTO department_clinicians (id, tenant_id, department_id, name, mmc_reg, shift)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(doctor.id, tenantId, departmentId, doctor.name, doctor.mmcReg, '10:00 AM – 02:00 PM');

      return this.findById(tenantId, departmentId);
    },

    sumVerifiedDoctors(tenantId) {
      const row = db
        .prepare(
          'SELECT COALESCE(SUM(verified_doctors_count), 0) AS total FROM departments WHERE tenant_id = ?'
        )
        .get(tenantId);
      return Number(row?.total ?? 0);
    },
  };
}
