
const departmentsModel = require("./departmentsModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { HttpError, parseId } = require("../../lib/utils");

const STATUS_OPTIONS = ["active", "inactive"];

// Resolve the tenant from the authenticated user.
// Super admins must explicitly select a tenant.
function getTenantId(req) {
  const role = String(req.user?.role || "").toLowerCase();

  if (role === "super_admin") {
    const requestedTenantId = req.get("X-Tenant-Id");

    if (!requestedTenantId) {
      throw new HttpError(
        400,
        "Please specify a tenant using the X-Tenant-Id header."
      );
    }

    return parseId(requestedTenantId);
  }

  if (req.user?.tenant_id == null) {
    throw new HttpError(403, "Tenant access is required.");
  }

  return parseId(String(req.user.tenant_id));
}

// Validate request body against the real departments schema.
function readBody(body = {}) {
  return {
    name: v.text(body, "name", "Department name", {
      required: true,
      max: 150,
    }),
    description: v.text(body, "description", "Description", {
      max: 5000,
    }),
    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "active"
    ),
  };
}

// Validate status-only requests.
function readStatus(body = {}) {
  return v.oneOf(
    body,
    "status",
    "Status",
    STATUS_OPTIONS,
    "active"
  );
}

// Load a department and its employee names within the tenant.
async function loadDepartment(id, tenantId) {
  const row = await departmentsModel.findById(id, tenantId);

  if (!row) {
    throw new HttpError(404, "Department not found.");
  }

  const employees = await departmentsModel.getEmployeeNames(
    row.id,
    tenantId
  );

  return {
    ...row,
    employees,
  };
}

// GET /api/departments
async function getAll(req, res) {
  const tenantId = getTenantId(req);
  const rows = await departmentsModel.getAll(tenantId);

  const departments = await Promise.all(
    rows.map(async (row) => {
      const employees = await departmentsModel.getEmployeeNames(
        row.id,
        tenantId
      );

      return {
        ...row,
        employees,
      };
    })
  );

  res.json({
    success: true,
    data: departments,
  });
}

// GET /api/departments/:id
async function getById(req, res) {
  const tenantId = getTenantId(req);
  const department = await loadDepartment(req.params.id, tenantId);

  res.json({
    success: true,
    data: department,
  });
}

// POST /api/departments
async function create(req, res) {
  const tenantId = getTenantId(req);
  const data = readBody(req.body);

  const duplicate = await departmentsModel.findDuplicateName(
    data.name,
    tenantId
  );

  if (duplicate) {
    throw new HttpError(
      409,
      "This department name already exists in this tenant."
    );
  }

  const department = await departmentsModel.create({
    ...data,
    tenantId,
  });

  await logActivity({
    userId: req.user.id,
    action: "Created department",
    details: `Created department: ${department.name}`,
  });

  const employees = await departmentsModel.getEmployeeNames(
    department.id,
    tenantId
  );

  res.status(201).json({
    success: true,
    message: "Department created successfully.",
    data: {
      ...department,
      employees,
    },
  });
}

// PUT /api/departments/:id
async function update(req, res) {
  const tenantId = getTenantId(req);
  const departmentId = parseId(String(req.params.id));
  const data = readBody(req.body);

  const existing = await departmentsModel.findById(
    departmentId,
    tenantId
  );

  if (!existing) {
    throw new HttpError(404, "Department not found.");
  }

  const duplicate = await departmentsModel.findDuplicateName(
    data.name,
    tenantId,
    departmentId
  );

  if (duplicate) {
    throw new HttpError(
      409,
      "This department name already exists in this tenant."
    );
  }

  const updated = await departmentsModel.update(
    departmentId,
    data,
    tenantId
  );

  await logActivity({
    userId: req.user.id,
    action: "Updated department",
    details: `Updated department: ${updated.name}`,
  });

  const employees = await departmentsModel.getEmployeeNames(
    departmentId,
    tenantId
  );

  res.json({
    success: true,
    message: "Department updated successfully.",
    data: {
      ...updated,
      employees,
    },
  });
}

// PATCH /api/departments/:id/status
async function updateStatus(req, res) {
  const tenantId = getTenantId(req);
  const departmentId = parseId(String(req.params.id));
  const status = readStatus(req.body);

  const existing = await departmentsModel.findById(
    departmentId,
    tenantId
  );

  if (!existing) {
    throw new HttpError(404, "Department not found.");
  }

  const updated = await departmentsModel.updateStatus(
    departmentId,
    status,
    tenantId
  );

  await logActivity({
    userId: req.user.id,
    action: "Updated department status",
    details: `Changed department "${updated.name}" status to ${updated.status}`,
  });

  const employees = await departmentsModel.getEmployeeNames(
    departmentId,
    tenantId
  );

  res.json({
    success: true,
    message: "Department status updated successfully.",
    data: {
      ...updated,
      employees,
    },
  });
}

// DELETE /api/departments/:id
async function remove(req, res) {
  const tenantId = getTenantId(req);
  const departmentId = parseId(String(req.params.id));

  const existing = await departmentsModel.findById(
    departmentId,
    tenantId
  );

  if (!existing) {
    throw new HttpError(404, "Department not found.");
  }

  await departmentsModel.remove(departmentId, tenantId);

  await logActivity({
    userId: req.user.id,
    action: "Deleted department",
    details: `Deleted department: ${existing.name}`,
  });

  res.json({
    success: true,
    message: "Department deleted successfully.",
    data: existing,
  });
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
