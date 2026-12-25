
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  parseId,
  formatDate,
  now,
} = require("../../lib/utils");

const model = require("./organizationsModel");

const STATUS_OPTIONS = ["Active", "Inactive"];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// Database row -> JSON response
function toJson(row) {
  return {
    id: row.id,
    name: row.name,
    contactPerson: row.contact_person,
    email: row.email,
    phone: row.phone,
    website: row.website,
    address: row.address || "",
    status: row.status,
    createdAt: formatDate(row.created_at),
  };
}

// Validate organization request body
function readBody(body = {}) {
  return {
    name: v.text(body, "name", "Organization name", {
      required: true,
      max: 150,
    }),

    contactPerson: v.text(
      body,
      "contactPerson",
      "Contact person",
      {
        required: true,
        max: 150,
      }
    ),

    email: v.email(body, "email", "Email address", {
      required: true,
    }),

    phone: v.text(body, "phone", "Phone number", {
      required: true,
      max: 30,
    }),

    website: v.text(body, "website", "Website", {
      max: 255,
    }),

    address: v.text(body, "address", "Address", {
      max: 5000,
    }),

    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Active"
    ),
  };
}

async function findRow(id) {
  const organizationId = parseId(id);
  const row = await model.findById(organizationId);

  if (!row) {
    throw new HttpError(404, "Organization not found.");
  }

  return row;
}

// GET /api/organizations
const getAll = asyncHandler(async (req, res) => {
  const rows = await model.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
});

// GET /api/organizations/:id
const getById = asyncHandler(async (req, res) => {
  const row = await findRow(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
});

// POST /api/organizations
const create = asyncHandler(async (req, res) => {
  const data = readBody(req.body);

  const row = await model.create(data, now());

  await logActivity(
    req,
    "Create",
    "Organizations",
    `Created organization ${data.name}`
  );

  res.status(201).json({
    success: true,
    data: toJson(row),
  });
});

// PUT /api/organizations/:id
const update = asyncHandler(async (req, res) => {
  const existing = await findRow(req.params.id);
  const data = readBody(req.body);

  const updatedRow = await model.update(existing.id, data);

  await logActivity(
    req,
    "Update",
    "Organizations",
    `Updated organization ${data.name}`
  );

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
});

// PATCH /api/organizations/:id/status
const updateStatus = asyncHandler(async (req, res) => {
  const existing = await findRow(req.params.id);

  const status = v.oneOf(
    req.body,
    "status",
    "Status",
    STATUS_OPTIONS
  );

  const updatedRow = await model.updateStatus(
    existing.id,
    status
  );

  await logActivity(
    req,
    "Update",
    "Organizations",
    `Changed organization ${existing.name} status to ${status}`
  );

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
});

// DELETE /api/organizations/:id
const remove = asyncHandler(async (req, res) => {
  const existing = await findRow(req.params.id);

  await model.remove(existing.id);

  await logActivity(
    req,
    "Delete",
    "Organizations",
    `Deleted organization ${existing.name}`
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
