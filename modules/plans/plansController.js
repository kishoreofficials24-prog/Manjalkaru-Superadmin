
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { HttpError, parseId } = require("../../lib/utils");

const model = require("./plansModel");

const STATUS_OPTIONS = ["Active", "Inactive"];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// Database model -> API response
function toJson(row) {
  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    planName: row.planName || row.name,
    monthlyPrice: String(row.monthlyPrice),
    annualPrice: String(row.annualPrice),

    // Compatibility with clients that expect a single price.
    price: String(row.monthlyPrice),

    features: Array.isArray(row.features) ? row.features : [],
    status:
      row.status === "active" ? "Active" : "Inactive",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// Validate and normalize the request body.
function readBody(body = {}) {
  const name = v.text(body, "name", "Plan name", {
    required: true,
    max: 100,
  });

  const monthlyPrice = v.money(
    body,
    "monthlyPrice",
    "Monthly price",
    { required: true }
  );

  const annualPrice = v.money(
    body,
    "annualPrice",
    "Annual price",
    { required: true }
  );

  const status = v.oneOf(
    body,
    "status",
    "Status",
    STATUS_OPTIONS,
    "Active"
  );

  const features = v.list(body, "features", "Features");

  return {
    name,
    monthlyPrice,
    annualPrice,
    status,
    features,
  };
}

async function findRow(id) {
  const planId = parseId(id);
  const row = await model.findById(planId);

  if (!row) {
    throw new HttpError(404, "Subscription plan not found.");
  }

  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const existing = await model.findByPlanCode(
    data.name,
    currentId
  );

  if (existing) {
    throw new HttpError(
      409,
      "A subscription plan with this name already exists."
    );
  }
}

// GET /api/plans
const getAll = asyncHandler(async (req, res) => {
  const rows = await model.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
});

// GET /api/plans/:id
const getById = asyncHandler(async (req, res) => {
  const row = await findRow(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
});

// POST /api/plans
const create = asyncHandler(async (req, res) => {
  const data = readBody(req.body);

  await checkDuplicates(data);

  const row = await model.create(data);

  await logActivity(
    req,
    "Create",
    "Plans & Pricing",
    `Created subscription plan ${data.name}`
  );

  res.status(201).json({
    success: true,
    data: toJson(row),
  });
});

// PUT /api/plans/:id
const update = asyncHandler(async (req, res) => {
  const existing = await findRow(req.params.id);
  const data = readBody(req.body);

  await checkDuplicates(data, existing.id);

  const updatedRow = await model.update(existing.id, data);

  await logActivity(
    req,
    "Update",
    "Plans & Pricing",
    `Updated subscription plan ${data.name}`
  );

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
});

// PATCH /api/plans/:id/status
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
    "Plans & Pricing",
    `Changed plan ${existing.name} status to ${status}`
  );

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
});

// Legacy route retained for compatibility.
// The database has no "popular" column, so this does not
// persist a popular flag.
const updatePopular = asyncHandler(async (req, res) => {
  await findRow(req.params.id);

  throw new HttpError(
    501,
    "Popular-plan settings are not supported by the current subscription_plans schema."
  );
});

// DELETE /api/plans/:id
const remove = asyncHandler(async (req, res) => {
  const existing = await findRow(req.params.id);

  await model.remove(existing.id);

  await logActivity(
    req,
    "Delete",
    "Plans & Pricing",
    `Deleted subscription plan ${existing.name}`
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
  updatePopular,
  remove,
};
