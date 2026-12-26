
const db = require("../../lib/db");
const bcrypt = require("bcryptjs");

const STATUSES = ["active", "inactive"];

function createError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function normalizeStatus(status) {
  const value = String(status || "active").toLowerCase();

  if (!STATUSES.includes(value)) {
    throw createError("Invalid organization status");
  }

  return value;
}

function normalizeTenantCode(name) {
  const base = String(name || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

  return `${base || "COMPANY"}-${Date.now()
    .toString(36)
    .toUpperCase()}`;
}

function duplicateError(message) {
  return createError(message, 409);
}

function validateOrganization(data, creating = true) {
  if (!String(data.name || "").trim()) {
    throw createError("Company name is required");
  }

  if (creating && !String(data.username || "").trim()) {
    throw createError("Username is required");
  }

  if (creating && !String(data.password || "")) {
    throw createError("Password is required");
  }

  if (
    creating &&
    String(data.password || "").length < 8
  ) {
    throw createError("Password must be at least 8 characters");
  }

  if (
    data.password &&
    String(data.password).length < 8
  ) {
    throw createError("Password must be at least 8 characters");
  }
}

function mapOrganization(row) {
  if (!row) return null;

  return {
    id: row.id,
    tenantId: row.tenant_id,
    name: row.company_name,
    username: row.username || "",
    email: row.email || "",
    contactPerson: row.contact_person || row.full_name || "",
    phone: row.phone || "",
    website: row.website || "",
    address: row.address || "",
    status: row.status,
    createdAt: row.created_at,
  };
}

const ORGANIZATION_SELECT = `
  SELECT
    t.id AS tenant_id,
    t.company_name,
    t.status,
    t.created_at,
    u.id AS admin_id,
    u.full_name,
    u.username,
    u.email,
    p.contact_person,
    p.phone,
    p.website,
    p.address
  FROM tenants t
  LEFT JOIN users u
    ON u.tenant_id = t.id
    AND u.role = 'company_admin'
  LEFT JOIN sa_organization_profiles p
    ON p.tenant_id = t.id
`;

async function getAll() {
  const rows = await db.query(
    `${ORGANIZATION_SELECT}
     ORDER BY t.id DESC`
  );

  return rows.map(mapOrganization);
}

async function getById(id) {
  const rows = await db.query(
    `${ORGANIZATION_SELECT}
     WHERE t.id = ?
     LIMIT 1`,
    [id]
  );

  return mapOrganization(rows[0] || null);
}

async function create(data) {
  validateOrganization(data, true);

  const name = String(data.name).trim();
  const username = String(data.username).trim();
  const email = String(data.email || "").trim() || null;
  const contactPerson =
    String(data.contactPerson || "").trim() || name;
  const status = normalizeStatus(data.status);

  const passwordHash = await bcrypt.hash(data.password, 12);
  const tenantCode = normalizeTenantCode(name);

  try {
    const organization = await db.transaction(async (connection) => {
      // lib/db.js transaction interface returns the query result
      // directly, not a [rows, fields] array.
      const tenantResult = await connection.query(
        `INSERT INTO tenants
           (company_name, tenant_code, status)
         VALUES (?, ?, ?)`,
        [name, tenantCode, status]
      );

      const tenantId = tenantResult.insertId;

      await connection.query(
        `INSERT INTO users
           (tenant_id, full_name, username, email,
            password_hash, role, status)
         VALUES (?, ?, ?, ?, ?, 'company_admin', ?)`,
        [
          tenantId,
          contactPerson,
          username,
          email,
          passwordHash,
          status,
        ]
      );

      await connection.query(
        `INSERT INTO sa_organization_profiles
           (tenant_id, contact_person, phone, website, address)
         VALUES (?, ?, ?, ?, ?)`,
        [
          tenantId,
          contactPerson,
          String(data.phone || "").trim() || null,
          String(data.website || "").trim() || null,
          String(data.address || "").trim() || null,
        ]
      );

      return {
        id: tenantId,
        tenantId,
        name,
        username,
        email: email || "",
        contactPerson,
        phone: String(data.phone || "").trim(),
        website: String(data.website || "").trim(),
        address: String(data.address || "").trim(),
        status,
      };
    });

    return organization;
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw duplicateError(
        "Company name, username, or email already exists"
      );
    }

    throw error;
  }
}

async function update(id, data) {
  validateOrganization(data, false);

  const existing = await getById(id);

  if (!existing) return null;

  const name = String(data.name).trim();
  const username = String(data.username || "").trim();
  const email = String(data.email || "").trim() || null;
  const contactPerson =
    String(data.contactPerson || "").trim() || name;
  const status = normalizeStatus(data.status);

  try {
    await db.transaction(async (connection) => {
      await connection.query(
        `UPDATE tenants
         SET company_name = ?, status = ?
         WHERE id = ?`,
        [name, status, id]
      );

      // Update the existing company admin.
      if (username) {
        await connection.query(
          `UPDATE users
           SET full_name = ?, username = ?, email = ?, status = ?
           WHERE tenant_id = ?
             AND role = 'company_admin'
           LIMIT 1`,
          [contactPerson, username, email, status, id]
        );
      } else {
        await connection.query(
          `UPDATE users
           SET full_name = ?, email = ?, status = ?
           WHERE tenant_id = ?
             AND role = 'company_admin'
           LIMIT 1`,
          [contactPerson, email, status, id]
        );
      }

      // An empty password keeps the current password.
      if (data.password) {
        const passwordHash = await bcrypt.hash(
          data.password,
          12
        );

        await connection.query(
          `UPDATE users
           SET password_hash = ?
           WHERE tenant_id = ?
             AND role = 'company_admin'
           LIMIT 1`,
          [passwordHash, id]
        );
      }

      // tenant_id has a UNIQUE index in this table.
      await connection.query(
        `INSERT INTO sa_organization_profiles
           (tenant_id, contact_person, phone, website, address)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           contact_person = VALUES(contact_person),
           phone = VALUES(phone),
           website = VALUES(website),
           address = VALUES(address)`,
        [
          id,
          contactPerson,
          String(data.phone || "").trim() || null,
          String(data.website || "").trim() || null,
          String(data.address || "").trim() || null,
        ]
      );
    });

    return getById(id);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw duplicateError("Username or email already exists");
    }

    throw error;
  }
}

async function updateStatus(id, statusValue) {
  const status = normalizeStatus(statusValue);

  const existing = await getById(id);

  if (!existing) return null;

  await db.transaction(async (connection) => {
    await connection.query(
      `UPDATE tenants
       SET status = ?
       WHERE id = ?`,
      [status, id]
    );

    await connection.query(
      `UPDATE users
       SET status = ?
       WHERE tenant_id = ?
         AND role = 'company_admin'`,
      [status, id]
    );
  });

  return getById(id);
}

async function remove(id) {
  // Soft-disable the tenant instead of deleting records that
  // other tables may reference.
  const existing = await getById(id);

  if (!existing) return false;

  await db.transaction(async (connection) => {
    await connection.query(
      `UPDATE tenants
       SET status = 'inactive'
       WHERE id = ?`,
      [id]
    );

    await connection.query(
      `UPDATE users
       SET status = 'inactive'
       WHERE tenant_id = ?
         AND role = 'company_admin'`,
      [id]
    );
  });

  return true;
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
