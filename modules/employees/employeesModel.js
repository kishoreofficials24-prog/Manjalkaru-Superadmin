
const db = require("../../lib/db");
const { HttpError, parseId, formatDate, now } = require("../../lib/utils");

function toJson(row) {
  return {
    id: row.id,
    employeeId: row.employee_id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    department: row.department,
    designation: row.designation,
    employmentType: row.employment_type,
    joiningDate: row.joining_date,
    salary: row.salary,
    status: row.status,
    address: row.address || "",
    notes: row.notes || "",
    createdAt: formatDate(row.created_at),
  };
}

async function findRow(id) {
  const [row] = await db.query(
    "SELECT * FROM employees WHERE id = ?",
    [parseId(id)]
  );

  if (!row) {
    throw new HttpError(404, "Employee not found.");
  }

  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [sameEmployeeId] = await db.query(
    "SELECT id FROM employees WHERE employee_id = ? AND id <> ?",
    [data.employeeId, currentId]
  );

  if (sameEmployeeId) {
    throw new HttpError(409, "This employee ID already exists.");
  }

  const [sameEmail] = await db.query(
    "SELECT id FROM employees WHERE email = ? AND id <> ?",
    [data.email, currentId]
  );

  if (sameEmail) {
    throw new HttpError(409, "This email address is already registered.");
  }
}

async function getAll() {
  const rows = await db.query(
    "SELECT * FROM employees ORDER BY id DESC"
  );

  return rows.map(toJson);
}

async function getById(id) {
  return toJson(await findRow(id));
}

async function create(data) {
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO employees (
      employee_id, name, email, phone, department, designation,
      employment_type, joining_date, salary, status, address, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.employeeId,
      data.name,
      data.email,
      data.phone,
      data.department,
      data.designation,
      data.employmentType,
      data.joiningDate,
      data.salary,
      data.status,
      data.address,
      data.notes,
      now(),
    ]
  );

  return toJson(await findRow(result.insertId));
}

async function update(id, data) {
  const row = await findRow(id);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE employees SET
      employee_id = ?, name = ?, email = ?, phone = ?, department = ?,
      designation = ?, employment_type = ?, joining_date = ?, salary = ?,
      status = ?, address = ?, notes = ?
    WHERE id = ?`,
    [
      data.employeeId,
      data.name,
      data.email,
      data.phone,
      data.department,
      data.designation,
      data.employmentType,
      data.joiningDate,
      data.salary,
      data.status,
      data.address,
      data.notes,
      row.id,
    ]
  );

  return toJson(await findRow(row.id));
}

async function remove(id) {
  const row = await findRow(id);

  await db.query(
    "DELETE FROM employees WHERE id = ?",
    [row.id]
  );

  return row;
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove,
};
