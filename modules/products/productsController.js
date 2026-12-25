
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  parseId,
  formatId,
  formatDate,
  now,
} = require("../../lib/utils");

const model = require("./productsModel");

const CATEGORY_OPTIONS = [
  "Web Application",
  "Mobile Application",
  "Website",
  "Desktop Application",
  "AI Solution",
  "Other",
];

const STATUS_OPTIONS = [
  "Active",
  "In Development",
  "Inactive",
];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// Database row -> JSON used by the Products page
function toJson(row) {
  return {
    id: formatId(row.id, "PRD"),
    name: row.name,
    code: row.code,
    category: row.category,
    version: row.version,
    billingType: row.billing_type,
    price: row.price,
    status: row.status,
    description: row.description || "",
    features: row.features || "",
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}) {
  return {
    name: v.text(body, "name", "Product name", {
      required: true,
      max: 150,
    }),

    code: v.text(body, "code", "Product code", {
      required: true,
      max: 60,
    }),

    category: v.oneOf(
      body,
      "category",
      "Category",
      CATEGORY_OPTIONS,
      "Web Application"
    ),

    version: v.text(body, "version", "Version", {
      required: true,
      max: 30,
    }),

    billingType:
      v.text(body, "billingType", "Billing type", {
        max: 40,
      }) || "One Time",

    price: v.money(body, "price", "Price", {
      required: true,
    }),

    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "In Development"
    ),

    description: v.text(
      body,
      "description",
      "Description",
      { max: 5000 }
    ),

    features: v.text(
      body,
      "features",
      "Features",
      { max: 5000 }
    ),
  };
}

async function findRow(id) {
  const productId = parseId(id, "PRD");
  const row = await model.findById(productId);

  if (!row) {
    throw new HttpError(404, "Product not found.");
  }

  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const existing = await model.findByCode(
    data.code,
    currentId
  );

  if (existing) {
    throw new HttpError(
      409,
      "This product code already exists."
    );
  }
}

// GET /api/products
const getAll = asyncHandler(async (req, res) => {
  const rows = await model.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
});

// GET /api/products/:id
const getById = asyncHandler(async (req, res) => {
  const row = await findRow(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
});

// POST /api/products
const create = asyncHandler(async (req, res) => {
  const data = readBody(req.body);

  await checkDuplicates(data);

  const row = await model.create(data, now());

  await logActivity(
    req,
    "Create",
    "Products",
    `Created product ${data.name}`
  );

  res.status(201).json({
    success: true,
    data: toJson(row),
  });
});

// PUT /api/products/:id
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
    "Products",
    `Updated product ${data.name}`
  );

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
});

// PATCH /api/products/:id/status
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
    "Products",
    `Changed product ${existing.name} status to ${status}`
  );

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
});

// DELETE /api/products/:id
const remove = asyncHandler(async (req, res) => {
  const existing = await findRow(req.params.id);

  await model.remove(existing.id);

  await logActivity(
    req,
    "Delete",
    "Products",
    `Deleted product ${existing.name}`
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
