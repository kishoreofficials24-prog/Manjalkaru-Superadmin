
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  parseId,
  formatDate,
  now,
} = require("../../lib/utils");

const model = require("./plansModel");

const BILLING_CYCLE_OPTIONS = [
  "Monthly",
  "Quarterly",
  "Yearly",
  "One Time",
];

const STATUS_OPTIONS = ["Active", "Inactive"];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// Database row -> JSON used by the Plans & Pricing page
function toJson(row) {
  return {
    id: row.id,
    planCode: row.plan_code,
    name: row.name,
    product: row.product,
    description: row.description || "",
    billingCycle: row.billing_cycle,
    price: String(row.price),
    setupFee: String(row.setup_fee),
    trialDays: String(row.trial_days),
    status: row.status,
    popular: Boolean(row.popular),
    features:
      typeof row.features === "string"
        ? JSON.parse(row.features || "[]")
        : row.features || [],
    limits: {
      users: row.limit_users || "Not specified",
      transactions: row.limit_transactions || "Not specified",
      storage: row.limit_storage || "Not specified",
    },
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}) {
  const limits =
    body.limits && typeof body.limits === "object"
      ? body.limits
      : {};

  const data = {
    planCode: v.text(body, "planCode", "Plan code", {
      required: true,
      max: 60,
    }),

    name: v.text(body, "name", "Plan name", {
      required: true,
      max: 150,
    }),

    product: v.text(body, "product", "Product name", {
      required: true,
      max: 150,
    }),

    description: v.text(body, "description", "Description", {
      max: 5000,
    }),

    billingCycle: v.oneOf(
      body,
      "billingCycle",
      "Billing cycle",
      BILLING_CYCLE_OPTIONS,
      "Monthly"
    ),

    price: v.money(body, "price", "Plan price", {
      required: true,
    }),

    setupFee: v.money(body, "setupFee", "Setup fee"),

    trialDays: v.int(body, "trialDays", "Trial days", {
      min: 0,
      max: 3650,
    }),

    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Active"
    ),

    popular: v.bool(body, "popular"),

    features: v.list(body, "features", "Features"),

    limitUsers: v.text(limits, "users", "Maximum users", {
      max: 60,
    }),

    limitTransactions: v.text(
      limits,
      "transactions",
      "Transactions",
      { max: 60 }
    ),

    limitStorage: v.text(limits, "storage", "Storage", {
      max: 60,
    }),
  };

  return data;
}

async function findRow(id) {
  const planId = parseId(id);
  const row = await model.findById(planId);

  if (!row) {
    throw new HttpError(404, "Plan not found.");
  }

  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const existing = await model.findByPlanCode(
    data.planCode,
    currentId
  );

  if (existing) {
    throw new HttpError(
      409,
      "This plan code already exists."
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

  const row = await model.create(data, now());

  await logActivity(
    req,
    "Create",
    "Plans & Pricing",
    `Created plan ${data.name}`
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

  const updatedRow = await model.update(
    existing.id,
    data
  );

  await logActivity(
    req,
    "Update",
    "Plans & Pricing",
    `Updated plan ${data.name}`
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

// PATCH /api/plans/:id/popular
const updatePopular = asyncHandler(async (req, res) => {
  const existing = await findRow(req.params.id);
  const popular = v.bool(req.body, "popular");

  const updatedRow = await model.updatePopular(
    existing.id,
    popular
  );

  await logActivity(
    req,
    "Update",
    "Plans & Pricing",
    `Changed popular flag of plan ${existing.name}`
  );

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
});

// DELETE /api/plans/:id
const remove = asyncHandler(async (req, res) => {
  const existing = await findRow(req.params.id);

  await model.remove(existing.id);

  await logActivity(
    req,
    "Delete",
    "Plans & Pricing",
    `Deleted plan ${existing.name}`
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
