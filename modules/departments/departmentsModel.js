
const db = require("../../lib/db");
const { HttpError, parseId } = require("../../lib/utils");

const VALID_STATUSES = ["active", "inactive"];

// Validate department status.
function normalizeStatus(status = "active") {
  const value = String(status).trim().toLowerCase();

  if (!VALID_STATUSES.includes(value)) {
    throw new HttpError(400, "Invalid department status.");
  }

  return value;
}

// Validate tenant ID.
function requireTenantId(tenantId) {
  if (
    tenantId === undefined ||
    tenantId === null ||
    String(tenantId).trim() === ""
  ) {
    throw new HttpError(400, "A tenant ID is required.");
  }

  return parseId(String(tenantId));
}

// Normalize a department name.
function normalizeName(name) {
  const value = String(name || "").trim();

  if (!value) {
    throw new HttpError(400, "Department name is required.");
  }

  if (value.length > 150) {
    throw new HttpError(
      400,
      "Department name cannot exceed 150 characters."
    );
  }

  return value;
}

// Normalize description.
function normalizeDescription(description) {
  if (description === undefined || description === null) {
    return null;
  }

  const value = String(description).trim();
  return value || null;
}

// Convert database row to API object.
function toJson(row) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    name: row.department_name,
    description: row.description || "",
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Find one department within the specified tenant.
async function findById(id, tenantId) {
  const tenant = requireTenantId(tenantId);
  const departmentId = parseId(String(id));

  const rows = await db.query(
    `SELECT
       id,
       tenant_id,
       department_name,
       description,
       status,
       created_at,
       updated_at
     FROM departments
     WHERE id = ?
       AND tenant_id = ?
     LIMIT 1`,
    [departmentId, tenant]
  );

  return rows.length ? toJson(rows[0]) : null;
}

// Get all departments for one tenant.
async function getAll(tenantId) {
  const tenant = requireTenantId(tenantId);

  const rows = await db.query(
    `SELECT
       id,
       tenant_id,
       department_name,
       description,
       status,
       created_at,
       updated_at
     FROM departments
     WHERE tenant_id = ?
     ORDER BY id DESC`,
    [tenant]
  );

  return rows.map(toJson);
}

// Find duplicate department name within the same tenant.
async function findDuplicateName(name, tenantId, currentId = null) {
  const tenant = requireTenantId(tenantId);
  const departmentName = normalizeName(name);

  let sql = `
    SELECT id
    FROM departments
    WHERE tenant_id = ?
      AND LOWER(department_name) = LOWER(?)
  `;

  const params = [tenant, departmentName];

  if (currentId !== null && currentId !== undefined) {
    sql += " AND id <> ?";
    params.push(parseId(String(currentId)));
  }

  sql += " LIMIT 1";

  const rows = await db.query(sql, params);

  return rows[0] || null;
}

// Get employees assigned to this department.
// Both department ID and tenant ID are checked.
async function getEmployeeNames(departmentId, tenantId) {
  const tenant = requireTenantId(tenantId);
  const id = parseId(String(departmentId));

  const rows = await db.query(
    `SELECT e.full_name
     FROM employees e
     INNER JOIN departments d
       ON d.id = e.department_id
      AND d.tenant_id = e.tenant_id
     WHERE d.id = ?
       AND d.tenant_id = ?
     ORDER BY e.full_name ASC`,
    [id, tenant]
  );

  return rows.map((row) => row.full_name);
}

// Create a department.
async function create(data) {
  const tenant = requireTenantId(data.tenantId);
  const name = normalizeName(data.name);
  const description = normalizeDescription(data.description);
  const status = normalizeStatus(data.status);

  const duplicate = await findDuplicateName(name, tenant);

  if (duplicate) {
    throw new HttpError(
      409,
      "This department name already exists in this tenant."
    );
  }

  const result = await db.query(
    `INSERT INTO departments (
       tenant_id,
       department_name,
       description,
       status
     )
     VALUES (?, ?, ?, ?)`,
    [tenant, name, description, status]
  );

  return findById(result.insertId, tenant);
}

// Update department details.
async function update(id, data, tenantId) {
  const tenant = requireTenantId(tenantId);
  const departmentId = parseId(String(id));
  const name = normalizeName(data.name);
  const description = normalizeDescription(data.description);
  const status = normalizeStatus(data.status);

  const existing = await findById(departmentId, tenant);

  if (!existing) {
    throw new HttpError(404, "Department not found.");
  }

  const duplicate = await findDuplicateName(
    name,
    tenant,
    departmentId
  );

  if (duplicate) {
    throw new HttpError(
      409,
      "This department name already exists in this tenant."
    );
  }

  await db.query(
    `UPDATE departments
     SET department_name = ?,
         description = ?,
         status = ?
     WHERE id = ?
       AND tenant_id = ?`,
    [name, description, status, departmentId, tenant]
  );

  return findById(departmentId, tenant);
}

// Update department status.
async function updateStatus(id, status, tenantId) {
  const tenant = requireTenantId(tenantId);
  const departmentId = parseId(String(id));
  const normalizedStatus = normalizeStatus(status);

  const result = await db.query(
    `UPDATE departments
     SET status = ?
     WHERE id = ?
       AND tenant_id = ?`,
    [normalizedStatus, departmentId, tenant]
  );

  // MySQL may return affectedRows = 0 when the status is unchanged.
  if (result.affectedRows === 0) {
    const existing = await findById(departmentId, tenant);

    if (!existing) {
      throw new HttpError(404, "Department not found.");
    }
  }

  return findById(departmentId, tenant);
}

// Delete department only when no employees are assigned.
async function remove(id, tenantId) {
  const tenant = requireTenantId(tenantId);
  const departmentId = parseId(String(id));

  const existing = await findById(departmentId, tenant);

  if (!existing) {
    throw new HttpError(404, "Department not found.");
  }

  const employees = await getEmployeeNames(departmentId, tenant);

  if (employees.length > 0) {
    throw new HttpError(
      409,
      "This department has employees assigned. Reassign them before deleting the department."
    );
  }

  const result = await db.query(
    `DELETE FROM departments
     WHERE id = ?
       AND tenant_id = ?`,
    [departmentId, tenant]
  );

  if (result.affectedRows === 0) {
    throw new HttpError(404, "Department not found.");
  }

  return existing;
}

module.exports = {
  findById,
  getAll,
  findDuplicateName,
  getEmployeeNames,
  create,
  update,
  updateStatus,
  remove,
};
