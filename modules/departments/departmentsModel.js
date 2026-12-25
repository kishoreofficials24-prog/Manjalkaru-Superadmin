
const db = require("../../lib/db");
const { HttpError, parseId, formatDate, now } = require("../../lib/utils");

function toJson(row, employees = []) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    head: row.head,
    description: row.description || "",
    location: row.location,
    budget: row.budget,
    status: row.status,
    createdDate: row.created_date,
    employees,
    createdAt: formatDate(row.created_at),
  };
}

async function findRow(id) {
  const [row] = await db.query(
    "SELECT * FROM departments WHERE id = ?",
    [parseId(id)]
  );

  if (!row) {
    throw new HttpError(404, "Department not found.");
  }

  return row;
}

async function employeeNames(departmentName) {
  const rows = await db.query(
    `SELECT name FROM employees
     WHERE department = ?
     AND status IN ('Active', 'On Leave')
     ORDER BY name`,
    [departmentName]
  );

  return rows.map((row) => row.name);
}

async function loadDepartment(id) {
  const row = await findRow(id);
  return toJson(row, await employeeNames(row.name));
}

async function checkDuplicates(data, currentId = 0) {
  const [sameCode] = await db.query(
    "SELECT id FROM departments WHERE code = ? AND id <> ?",
    [data.code, currentId]
  );

  if (sameCode) {
    throw new HttpError(409, "This department code already exists.");
  }

  const [sameName] = await db.query(
    "SELECT id FROM departments WHERE name = ? AND id <> ?",
    [data.name, currentId]
  );

  if (sameName) {
    throw new HttpError(409, "This department name already exists.");
  }
}

async function getAll() {
  const rows = await db.query(
    "SELECT * FROM departments ORDER BY id DESC"
  );

  const data = [];

  for (const row of rows) {
    data.push(toJson(row, await employeeNames(row.name)));
  }

  return data;
}

async function getById(id) {
  return loadDepartment(id);
}

async function create(data) {
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO departments (
      code, name, head, description, location, budget, status,
      created_date, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.code,
      data.name,
      data.head,
      data.description,
      data.location,
      data.budget,
      data.status,
      data.createdDate,
      now(),
    ]
  );

  return loadDepartment(result.insertId);
}

async function update(id, data) {
  const row = await findRow(id);

  await checkDuplicates(data, row.id);

  await db.transaction(async (tx) => {
    await tx.query(
      `UPDATE departments SET
        code = ?, name = ?, head = ?, description = ?, location = ?,
        budget = ?, status = ?, created_date = ?
      WHERE id = ?`,
      [
        data.code,
        data.name,
        data.head,
        data.description,
        data.location,
        data.budget,
        data.status,
        data.createdDate,
        row.id,
      ]
    );

    // Keep employee department names synchronized after a rename.
    await tx.query(
      "UPDATE employees SET department = ? WHERE department = ?",
      [data.name, row.name]
    );
  });

  return loadDepartment(row.id);
}

async function updateStatus(id, status) {
  const row = await findRow(id);

  await db.query(
    "UPDATE departments SET status = ? WHERE id = ?",
    [status, row.id]
  );

  return loadDepartment(row.id);
}

async function remove(id) {
  const row = await findRow(id);

  if ((await employeeNames(row.name)).length > 0) {
    throw new HttpError(
      409,
      "This department has employees assigned. Reassign them before deleting the department."
    );
  }

  await db.query(
    "DELETE FROM departments WHERE id = ?",
    [row.id]
  );

  return row;
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
