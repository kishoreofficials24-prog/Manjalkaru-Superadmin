
const employeesModel = require("./employeesModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { HttpError, formatDate, now } = require("../../lib/utils");

const EMPLOYMENT_TYPE_OPTIONS = [
  "Full Time",
  "Part Time",
  "Intern",
  "Contract",
  "Freelancer",
];

const STATUS_OPTIONS = [
  "Active",
  "On Leave",
  "Resigned",
  "Terminated",
];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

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

function readBody(body = {}) {
  const data = {
    employeeId: v.text(body, "employeeId", "Employee ID", {
      required: true,
      max: 60,
    }),
    name: v.text(body, "name", "Name", {
      required: true,
      max: 150,
    }),
    email: v.email(body, "email", "Email address", {
      required: true,
    }),
    phone: v.text(body, "phone", "Phone number", {
      required: true,
      max: 30,
    }),
    department: v.text(body, "department", "Department", {
      required: true,
      max: 100,
    }),
    designation: v.text(body, "designation", "Designation", {
      required: true,
      max: 100,
    }),
    employmentType: v.oneOf(
      body,
      "employmentType",
      "Employment type",
      EMPLOYMENT_TYPE_OPTIONS,
      "Full Time"
    ),
    joiningDate: v.date(body, "joiningDate", "Joining date", {
      required: true,
    }),
    salary: v.money(body, "salary", "Salary", {
      required: true,
    }),
    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Active"
    ),
    address: v.text(body, "address", "Address", {
      max: 5000,
    }),
    notes: v.text(body, "notes", "Notes", {
      max: 5000,
    }),
  };

  if (!/^[0-9+\-\s]{7,15}$/.test(data.phone)) {
    throw new HttpError(400, "Please enter a valid phone number.");
  }

  return data;
}

async function checkDuplicates(data, currentId = 0) {
  const duplicateEmployeeId =
    await employeesModel.findDuplicateEmployeeId(
      data.employeeId,
      currentId
    );

  if (duplicateEmployeeId) {
    throw new HttpError(409, "This employee ID already exists.");
  }

  const duplicateEmail =
    await employeesModel.findDuplicateEmail(
      data.email,
      currentId
    );

  if (duplicateEmail) {
    throw new HttpError(
      409,
      "This email address is already registered."
    );
  }
}

// GET /api/employees
const getAll = asyncHandler(async (req, res) => {
  const rows = await employeesModel.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
});

// GET /api/employees/:id
const getById = asyncHandler(async (req, res) => {
  const row = await employeesModel.findById(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
});

// POST /api/employees
const create = asyncHandler(async (req, res) => {
  const data = readBody(req.body);

  await checkDuplicates(data);

  const employeeId = await employeesModel.create(data, now());

  await logActivity(
    req,
    "Create",
    "Employees",
    `Created employee ${data.name}`
  );

  const employee = await employeesModel.findById(employeeId);

  res.status(201).json({
    success: true,
    data: toJson(employee),
  });
});

// PUT /api/employees/:id
const update = asyncHandler(async (req, res) => {
  const existingEmployee = await employeesModel.findById(
    req.params.id
  );

  const data = readBody(req.body);

  await checkDuplicates(data, existingEmployee.id);

  await employeesModel.update(existingEmployee.id, data);

  await logActivity(
    req,
    "Update",
    "Employees",
    `Updated employee ${data.name}`
  );

  const employee = await employeesModel.findById(
    req.params.id
  );

  res.json({
    success: true,
    data: toJson(employee),
  });
});

// DELETE /api/employees/:id
const remove = asyncHandler(async (req, res) => {
  const employee = await employeesModel.findById(req.params.id);

  await employeesModel.remove(employee.id);

  await logActivity(
    req,
    "Delete",
    "Employees",
    `Deleted employee ${employee.name}`
  );

  res.json({
    success: true,
  });
});

module.exports = {
  asyncHandler,
  toJson,
  readBody,
  getAll,
  getById,
  create,
  update,
  remove,
};
