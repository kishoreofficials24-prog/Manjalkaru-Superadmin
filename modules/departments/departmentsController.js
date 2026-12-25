
const departmentsModel = require("./departmentsModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { HttpError, parseId, formatDate, now } = require("../../lib/utils");

const STATUS_OPTIONS = ["Active", "Inactive"];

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

function readBody(body = {}) {
  const data = {
    code: v.text(body, "code", "Department code", {
      required: true,
      max: 60,
    }),
    name: v.text(body, "name", "Department name", {
      required: true,
      max: 100,
    }),
    head: v.text(body, "head", "Department head", {
      max: 150,
    }),
    description: v.text(body, "description", "Description", {
      max: 5000,
    }),
    location: v.text(body, "location", "Location", {
      max: 150,
    }),
    budget: v.money(body, "budget", "Budget", {
      required: true,
    }),
    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Active"
    ),
    createdDate: v.date(body, "createdDate", "Created date", {
      required: true,
    }),
  };

  data.code = data.code.toUpperCase();

  return data;
}

async function findRow(id) {
  const parsedId = parseId(id);
  const row = await departmentsModel.findById(parsedId);

  if (!row) {
    throw new HttpError(404, "Department not found.");
  }

  return row;
}

async function loadDepartment(id) {
  const row = await findRow(id);
  const employees = await departmentsModel.getEmployeeNames(row.name);

  return toJson(row, employees);
}

async function checkDuplicates(data, currentId = 0) {
  const sameCode = await departmentsModel.findDuplicateCode(
    data.code,
    currentId
  );

  if (sameCode) {
    throw new HttpError(409, "This department code already exists.");
  }

  const sameName = await departmentsModel.findDuplicateName(
    data.name,
    currentId
  );

  if (sameName) {
    throw new HttpError(409, "This department name already exists.");
  }
}

// GET /api/departments
async function getAll(req, res) {
  const rows = await departmentsModel.getAll();
  const data = [];

  for (const row of rows) {
    const employees = await departmentsModel.getEmployeeNames(row.name);
    data.push(toJson(row, employees));
  }

  res.json({ success: true, data });
}

// GET /api/departments/:id
async function getById(req, res) {
  res.json({
    success: true,
    data: await loadDepartment(req.params.id),
  });
}

// POST /api/departments
async function create(req, res) {
  const data = readBody(req.body);

  await checkDuplicates(data);

  const result = await departmentsModel.create({
    ...data,
    createdAt: now(),
  });

  await logActivity(
    req,
    "Create",
    "Departments",
    `Created department ${data.name}`
  );

  res.status(201).json({
    success: true,
    data: await loadDepartment(result.insertId),
  });
}

// PUT /api/departments/:id
async function update(req, res) {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);

  await checkDuplicates(data, row.id);

  await departmentsModel.update(row.id, data, row.name);

  await logActivity(
    req,
    "Update",
    "Departments",
    `Updated department ${data.name}`
  );

  res.json({
    success: true,
    data: await loadDepartment(req.params.id),
  });
}

// PATCH /api/departments/:id/status
async function updateStatus(req, res) {
  const row = await findRow(req.params.id);

  const status = v.oneOf(
    req.body,
    "status",
    "Status",
    STATUS_OPTIONS
  );

  await departmentsModel.updateStatus(row.id, status);

  await logActivity(
    req,
    "Update",
    "Departments",
    `Changed department ${row.name} status to ${status}`
  );

  res.json({
    success: true,
    data: await loadDepartment(req.params.id),
  });
}

// DELETE /api/departments/:id
async function remove(req, res) {
  const row = await findRow(req.params.id);
  const employees = await departmentsModel.getEmployeeNames(row.name);

  if (employees.length > 0) {
    throw new HttpError(
      409,
      "This department has employees assigned. Reassign them before deleting the department."
    );
  }

  await departmentsModel.remove(row.id);

  await logActivity(
    req,
    "Delete",
    "Departments",
    `Deleted department ${row.name}`
  );

  res.json({ success: true });
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
