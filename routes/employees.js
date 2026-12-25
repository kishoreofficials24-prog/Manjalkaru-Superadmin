// EMPLOYEES  ->  /api/employees

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatDate, now } = require("../lib/utils");

const router = express.Router();

const EMPLOYMENT_TYPE_OPTIONS = ["Full Time", "Part Time", "Intern", "Contract", "Freelancer"];
const STATUS_OPTIONS = ["Active", "On Leave", "Resigned", "Terminated"];

// Database row -> JSON used by the Employees page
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

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    employeeId: v.text(body, "employeeId", "Employee ID", { required: true, max: 60 }),
    name: v.text(body, "name", "Name", { required: true, max: 150 }),
    email: v.email(body, "email", "Email address", { required: true }),
    phone: v.text(body, "phone", "Phone number", { required: true, max: 30 }),
    department: v.text(body, "department", "Department", { required: true, max: 100 }),
    designation: v.text(body, "designation", "Designation", { required: true, max: 100 }),
    employmentType: v.oneOf(body, "employmentType", "Employment type", EMPLOYMENT_TYPE_OPTIONS, "Full Time"),
    joiningDate: v.date(body, "joiningDate", "Joining date", { required: true }),
    salary: v.money(body, "salary", "Salary", { required: true }),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Active"),
    address: v.text(body, "address", "Address", { max: 5000 }),
    notes: v.text(body, "notes", "Notes", { max: 5000 }),
  };

  if (!/^[0-9+\-\s]{7,15}$/.test(data.phone)) {
    throw new HttpError(400, "Please enter a valid phone number.");
  }

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM employees WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Employee not found.");
  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [sameEmployeeId] = await db.query("SELECT id FROM employees WHERE employee_id = ? AND id <> ?", [data.employeeId, currentId]);
  if (sameEmployeeId) throw new HttpError(409, "This employee ID already exists.");
  const [sameEmail] = await db.query("SELECT id FROM employees WHERE email = ? AND id <> ?", [data.email, currentId]);
  if (sameEmail) throw new HttpError(409, "This email address is already registered.");
}

// GET /api/employees
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM employees ORDER BY id DESC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/employees/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/employees
router.post("/", async (req, res) => {
  const data = readBody(req.body);
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO employees (
      employee_id, name, email, phone, department, designation, employment_type,
      joining_date, salary, status, address, notes, created_at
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
  await logActivity(req, "Create", "Employees", `Created employee ${data.name}`);
  res.status(201).json({ success: true, data: toJson(await findRow(result.insertId)) });
});

// PUT /api/employees/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE employees SET
      employee_id = ?, name = ?, email = ?, phone = ?, department = ?, designation = ?,
      employment_type = ?, joining_date = ?, salary = ?, status = ?, address = ?,
      notes = ?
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
  await logActivity(req, "Update", "Employees", `Updated employee ${data.name}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/employees/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM employees WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Employees", `Deleted employee ${row.name}`);
  res.json({ success: true });
});

module.exports = router;
