function mapDoctorRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    specialty: row.specialty,
    departmentId: row.department_id,
    mmcReg: row.mmc_reg,
    qualification: row.qualification,
    experienceYears: row.experience_years,
    submittedAt: row.submitted_at,
    status: row.status,
    ...(row.verified_at ? { verifiedAt: row.verified_at } : {}),
    ...(row.verified_by ? { verifiedBy: row.verified_by } : {}),
    documents: {
      mmcCertificate: Boolean(row.doc_mmc_certificate),
      identityKyc: Boolean(row.doc_identity_kyc),
      degreeProof: Boolean(row.doc_degree_proof),
    },
    ...(row.notes ? { notes: row.notes } : {}),
  };
}

/**
 * Data access for doctor verification queue profiles, scoped by tenant.
 */
export function createDoctorsRepository(db) {
  return {
    listByTenant(tenantId, { status = 'all' } = {}) {
      const clauses = ['tenant_id = ?'];
      const params = [tenantId];

      if (status === 'pending') {
        clauses.push("status != 'Verified'");
      } else if (status && status !== 'all') {
        clauses.push('status = ?');
        params.push(status);
      }

      const rows = db
        .prepare(`SELECT * FROM doctors WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC, rowid ASC`)
        .all(...params);
      return rows.map(mapDoctorRow);
    },

    findById(tenantId, doctorId) {
      const row = db
        .prepare('SELECT * FROM doctors WHERE tenant_id = ? AND id = ?')
        .get(tenantId, doctorId);
      return mapDoctorRow(row);
    },

    findByMmcReg(tenantId, mmcReg) {
      const row = db
        .prepare('SELECT * FROM doctors WHERE tenant_id = ? AND LOWER(mmc_reg) = LOWER(?)')
        .get(tenantId, mmcReg);
      return mapDoctorRow(row);
    },

    countPending(tenantId) {
      const row = db
        .prepare("SELECT COUNT(*) AS count FROM doctors WHERE tenant_id = ? AND status = 'Pending'")
        .get(tenantId);
      return Number(row?.count ?? 0);
    },

    nextDoctorId(tenantId) {
      const row = db
        .prepare('SELECT COUNT(*) AS count FROM doctors WHERE tenant_id = ?')
        .get(tenantId);
      return `DOC-${1055 + Number(row?.count ?? 0)}`;
    },

    create(tenantId, doctor) {
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO doctors (
          id, tenant_id, name, specialty, department_id, mmc_reg, qualification,
          experience_years, submitted_at, status, verified_at, verified_by,
          doc_mmc_certificate, doc_identity_kyc, doc_degree_proof, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', NULL, NULL, 1, 1, 1, ?, ?, ?)`
      ).run(
        doctor.id,
        tenantId,
        doctor.name,
        doctor.specialty,
        doctor.departmentId,
        doctor.mmcReg,
        doctor.qualification,
        doctor.experienceYears,
        doctor.submittedAt,
        doctor.notes ?? null,
        now,
        now
      );

      return this.findById(tenantId, doctor.id);
    },

    markVerified(tenantId, doctorId, { verifiedAt, verifiedBy }) {
      const now = new Date().toISOString();
      db.prepare(
        `UPDATE doctors
         SET status = 'Verified', verified_at = ?, verified_by = ?, updated_at = ?
         WHERE tenant_id = ? AND id = ?`
      ).run(verifiedAt, verifiedBy, now, tenantId, doctorId);

      return this.findById(tenantId, doctorId);
    },

    markClarificationRequested(tenantId, doctorId, note) {
      const now = new Date().toISOString();
      db.prepare(
        `UPDATE doctors
         SET status = 'ClarificationRequested', notes = ?, updated_at = ?
         WHERE tenant_id = ? AND id = ?`
      ).run(note, now, tenantId, doctorId);

      return this.findById(tenantId, doctorId);
    },
  };
}
