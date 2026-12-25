
const rolesModel = require("./rolesModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { MODULES, PERMISSION_TYPES } = require("../../lib/roles");
const { HttpError } = require("../../lib/utils");

const STATUS_OPTIONS = ["Active", "Inactive"];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function toJson(row) {
  let permissions = row.permissions;

  if (typeof permissions === "string") {
    try {
      permissions = JSON.parse(permissions);
    } catch {
      permissions = {};
    }
  }

  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description || "",
    category: row.category,
    status: row.status,
    protected: Boolean(row.is_protected),
    permissions: permissions || {},
  };
}

function readBody(body = {}) {
  const permissions = {};

  for (const module of MODULES) {
    permissions[module] = {};

    for (const type of PERMISSION_TYPES) {
      permissions[module][type] =
        body.permissions?.[module]?.[type] === true;
    }
  }

  return {
    name: v.text(body, "name", "Role name", {
      required: true,
      max: 100,
    }),

    code: v.text(body, "code", "Role code", {
      required: true,
      max: 100,
    })
      .toUpperCase()
      .replace(/\s+/g, "_"),

    description: v.text(body, "description", "Description", {
      max: 5000,
    }),

    category:
      v.text(body, "category", "Category", { max: 40 }) ||
      "Custom",

    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Active"
    ),

    permissions,
  };
}

async function checkDuplicates(data, currentId = 0) {
  const existing = await rolesModel.findByCode(
    data.code,
    currentId
  );

  if (existing) {
    throw new HttpError(
      409,
      "This role code already exists."
    );
  }
}

// GET /api/roles
const getAll = asyncHandler(async (req, res) => {
  const rows = await rolesModel.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
});

// GET /api/roles/:id
const getById = asyncHandler(async (req, res) => {
  const row = await rolesModel.findById(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
});

// POST /api/roles
const create = asyncHandler(async (req, res) => {
  const data = readBody(req.body);

  await checkDuplicates(data);

  const row = await rolesModel.create(data);

  await logActivity(
    req,
    "Create",
    "Roles & Permissions",
    `Created role ${data.name}`
  );

  res.status(201).json({
    success: true,
    data: toJson(row),
  });
});

// PUT /api/roles/:id
const update = asyncHandler(async (req, res) => {
  const row = await rolesModel.findById(req.params.id);
  const data = readBody(req.body);

  if (row.code === "SUPER_ADMIN") {
    throw new HttpError(
      400,
      "The Super Admin role always has full access and cannot be edited."
    );
  }

  if (row.is_protected) {
    data.code = row.code;
    data.status = row.status;
  }

  await checkDuplicates(data, row.id);

  const updated = await rolesModel.update(row.id, data);

  await logActivity(
    req,
    "Update",
    "Roles & Permissions",
    `Updated role ${data.name}`
  );

  res.json({
    success: true,
    data: toJson(updated),
  });
});

// PATCH /api/roles/:id/status
const updateStatus = asyncHandler(async (req, res) => {
  const row = await rolesModel.findById(req.params.id);

  if (row.is_protected) {
    throw new HttpError(
      400,
      "Protected system roles cannot be deactivated here."
    );
  }

  const status = v.oneOf(
    req.body,
    "status",
    "Status",
    STATUS_OPTIONS
  );

  const updated = await rolesModel.updateStatus(
    row.id,
    status
  );

  await logActivity(
    req,
    "Update",
    "Roles & Permissions",
    `Changed role ${row.name} status to ${status}`
  );

  res.json({
    success: true,
    data: toJson(updated),
  });
});

// DELETE /api/roles/:id
const remove = asyncHandler(async (req, res) => {
  const row = await rolesModel.findById(req.params.id);

  if (row.is_protected) {
    throw new HttpError(
      400,
      "System roles cannot be deleted."
    );
  }

  await rolesModel.remove(row.id);

  await logActivity(
    req,
    "Delete",
    "Roles & Permissions",
    `Deleted role ${row.name}`
  );

  res.json({ success: true });
});

module.exports = {
  asyncHandler,
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
