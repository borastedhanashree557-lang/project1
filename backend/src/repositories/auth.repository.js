/**
 * Data access for user authentication and tenant identity lookup.
 */
export function createAuthRepository(db) {
  function mapUser(row) {
    if (!row) return null;
    return {
      id: row.id,
      tenantId: row.tenant_id,
      tenantName: row.tenant_name,
      email: row.email,
      name: row.name,
      role: row.role,
      passwordHash: row.password_hash,
      status: row.status,
    };
  }

  return {
    findByEmail(email) {
      const row = db
        .prepare(
          `SELECT u.id, u.tenant_id, t.name AS tenant_name, u.email, u.name, u.role, u.password_hash, u.status
           FROM users u
           JOIN tenants t ON t.id = u.tenant_id
           WHERE u.email = ?`
        )
        .get(email.toLowerCase());
      return mapUser(row);
    },

    findActiveUserById(userId) {
      const row = db
        .prepare(
          `SELECT u.id, u.tenant_id, t.name AS tenant_name, u.email, u.name, u.role, u.status
           FROM users u
           JOIN tenants t ON t.id = u.tenant_id
           WHERE u.id = ? AND u.status = 'ACTIVE'`
        )
        .get(userId);
      if (!row) return null;
      return {
        id: row.id,
        tenantId: row.tenant_id,
        tenantName: row.tenant_name,
        email: row.email,
        name: row.name,
        role: row.role,
        status: row.status,
      };
    },
  };
}
