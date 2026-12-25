// DEPARTMENTS  ->  /api/departments

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatDate, now } = require("../lib/utils");

const router = express.Router();

const STATUS_OPTIONS = ["Active", "Inactive"];

// Database row -> JSON used by the Departments page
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

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    code: v.text(body, "code", "Department code", { required: true, max: 60 }),
    name: v.text(body, "name", "Department name", { required: true, max: 100 }),
    head: v.text(body, "head", "Department head", { max: 150 }),
    description: v.text(body, "description", "Description", { max: 5000 }),
    location: v.text(body, "location", "Location", { max: 150 }),
    budget: v.money(body, "budget", "Budget", { required: true }),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Active"),
    createdDate: v.date(body, "createdDate", "Created date", { required: true }),
  };

  data.code = data.code.toUpperCase();

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM departments WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Department not found.");
  return row;
}

// Employees are read from the employees table, so both pages always match.
async function employeeNames(departmentName) {
  const rows = await db.query(
    "SELECT name FROM employees WHERE department = ? AND status IN ('Active', 'On Leave') ORDER BY name",
    [departmentName]
  );
  return rows.map((row) => row.name);
}

async function loadDepartment(id) {
  const row = await findRow(id);
  return toJson(row, await employeeNames(row.name));
}

async function checkDuplicates(data, currentId = 0) {
  const [sameCode] = await db.query("SELECT id FROM departments WHERE code = ? AND id <> ?", [data.code, currentId]);
  if (sameCode) throw new HttpError(409, "This department code already exists.");
  const [sameName] = await db.query("SELECT id FROM departments WHERE name = ? AND id <> ?", [data.name, currentId]);
  if (sameName) throw new HttpError(409, "This department name already exists.");
}

// GET /api/departments
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM departments ORDER BY id DESC");
  const data = [];
  for (const row of rows) data.push(toJson(row, await employeeNames(row.name)));
  res.json({ success: true, data });
});

// GET /api/departments/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: await loadDepartment(req.params.id) });
});

// POST /api/departments
router.post("/", async (req, res) => {
  const data = readBody(req.body);
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO departments (
      code, name, head, description, location, budget, status, created_date, created_at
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
  await logActivity(req, "Create", "Departments", `Created department ${data.name}`);
  res.status(201).json({ success: true, data: await loadDepartment(result.insertId) });
});

// PUT /api/departments/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);
  await checkDuplicates(data, row.id);

  await db.transaction(async (tx) => {
    await tx.query(
      `UPDATE departments SET
      code = ?, name = ?, head = ?, description = ?, location = ?, budget = ?, status = ?,
      created_date = ?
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
    // A renamed department keeps its employees.
    await tx.query("UPDATE employees SET department = ? WHERE department = ?", [data.name, row.name]);
  });
  await logActivity(req, "Update", "Departments", `Updated department ${data.name}`);
  res.json({ success: true, data: await loadDepartment(req.params.id) });
});

// PATCH /api/departments/:id/status   body: { status }
router.patch("/:id/status", async (req, res) => {
  const row = await findRow(req.params.id);
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  await db.query("UPDATE departments SET status = ? WHERE id = ?", [status, row.id]);
  await logActivity(req, "Update", "Departments", `Changed department ${row.name} status to ${status}`);
  res.json({ success: true, data: await loadDepartment(req.params.id) });
});

// DELETE /api/departments/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  if ((await employeeNames(row.name)).length > 0) {
    throw new HttpError(409, "This department has employees assigned. Reassign them before deleting the department.");
  }
  await db.query("DELETE FROM departments WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Departments", `Deleted department ${row.name}`);
  res.json({ success: true });
});

module.exports = router;
