
const model = require("./leadsModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  formatId,
  formatDate,
  now,
} = require("../../lib/utils");

const STATUS_OPTIONS = [
  "New",
  "Contacted",
  "Qualified",
  "Proposal",
  "Won",
  "Lost",
];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// Database row -> JSON used by the Leads page
function toJson(row) {
  return {
    id: formatId(row.id, "LD"),
    company: row.company,
    contactPerson: row.contact_person,
    email: row.email,
    phone: row.phone,
    location: row.location,
    source: row.source,
    product: row.product,
    estimatedValue: row.estimated_value,
    status: row.status,
    followUpDate: row.follow_up_date || "",
    notes: row.notes || "",
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}) {
  return {
    company: v.text(body, "company", "Company", {
      required: true,
      max: 150,
    }),
    contactPerson: v.text(
      body,
      "contactPerson",
      "Contact person",
      { required: true, max: 150 }
    ),
    email: v.email(body, "email", "Email address", {
      required: true,
    }),
    phone: v.text(body, "phone", "Phone number", {
      required: true,
      max: 30,
    }),
    location: v.text(body, "location", "Location", {
      max: 150,
    }),
    source:
      v.text(body, "source", "Source", { max: 60 }) ||
      "Website",
    product: v.text(body, "product", "Product", {
      max: 150,
    }),
    estimatedValue: v.money(
      body,
      "estimatedValue",
      "Estimated deal value"
    ),
    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "New"
    ),
    followUpDate: v.date(
      body,
      "followUpDate",
      "Follow-up date"
    ),
    notes: v.text(body, "notes", "Notes", {
      max: 5000,
    }),
  };
}

async function checkDuplicates(data, currentId = 0) {
  const existing = await model.findByEmail(
    data.email,
    currentId
  );

  if (existing) {
    throw new HttpError(
      409,
      "A lead with this email address already exists."
    );
  }
}

// GET /api/leads
const getAll = asyncHandler(async (req, res) => {
  const rows = await model.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
});

// GET /api/leads/:id
const getById = asyncHandler(async (req, res) => {
  const row = await model.findById(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
});

// POST /api/leads
const create = asyncHandler(async (req, res) => {
  const data = readBody(req.body);

  await checkDuplicates(data);

  const row = await model.create(data, now());

  await logActivity(
    req,
    "Create",
    "Leads",
    `Created lead ${data.company}`
  );

  res.status(201).json({
    success: true,
    data: toJson(row),
  });
});

// PUT /api/leads/:id
const update = asyncHandler(async (req, res) => {
  const current = await model.findById(req.params.id);
  const data = readBody(req.body);

  await checkDuplicates(data, current.id);

  const row = await model.update(current.id, data);

  await logActivity(
    req,
    "Update",
    "Leads",
    `Updated lead ${data.company}`
  );

  res.json({
    success: true,
    data: toJson(row),
  });
});

// PATCH /api/leads/:id/status
const updateStatus = asyncHandler(async (req, res) => {
  const current = await model.findById(req.params.id);

  const status = v.oneOf(
    req.body,
    "status",
    "Status",
    STATUS_OPTIONS
  );

  const row = await model.updateStatus(current.id, status);

  await logActivity(
    req,
    "Update",
    "Leads",
    `Changed lead ${row.company} status to ${status}`
  );

  res.json({
    success: true,
    data: toJson(row),
  });
});

// DELETE /api/leads/:id
const remove = asyncHandler(async (req, res) => {
  const row = await model.remove(req.params.id);

  await logActivity(
    req,
    "Delete",
    "Leads",
    `Deleted lead ${row.company}`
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
