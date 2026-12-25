
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  parseId,
  formatDate,
  now,
  today,
} = require("../../lib/utils");

const model = require("./notificationsModel");

const CATEGORY_OPTIONS = [
  "Announcement",
  "System Alert",
  "Product Update",
  "Reminder",
  "Payment",
  "General",
];

const AUDIENCE_OPTIONS = [
  "All Employees",
  "Admins",
  "Team Leads",
  "Developers",
  "All Clients",
  "Specific Company",
  "Everyone",
];

const PRIORITY_OPTIONS = ["Normal", "Important", "Urgent"];

const STATUS_OPTIONS = [
  "Draft",
  "Published",
  "Scheduled",
  "Expired",
];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function toJson(row) {
  return {
    id: row.id,
    title: row.title,
    message: row.message || "",
    category: row.category,
    audience: row.audience,
    company: row.company,
    priority: row.priority,
    status: row.status,
    createdDate: row.created_date,
    publishDate: row.publish_date || "",
    expiryDate: row.expiry_date || "",
    createdBy: row.created_by,
    createdAt: formatDate(row.created_at),
  };
}

function readBody(body = {}, existing, req) {
  const data = {
    title: v.text(body, "title", "Title", {
      required: true,
      max: 200,
    }),
    message: v.text(body, "message", "Message", {
      required: true,
      max: 5000,
    }),
    category: v.oneOf(
      body,
      "category",
      "Category",
      CATEGORY_OPTIONS,
      "Announcement"
    ),
    audience: v.oneOf(
      body,
      "audience",
      "Audience",
      AUDIENCE_OPTIONS,
      "All Employees"
    ),
    company: v.text(body, "company", "Company", {
      max: 150,
    }),
    priority: v.oneOf(
      body,
      "priority",
      "Priority",
      PRIORITY_OPTIONS,
      "Normal"
    ),
    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Draft"
    ),
    createdDate: v.date(
      body,
      "createdDate",
      "Created date",
      { required: true }
    ),
    publishDate: v.date(
      body,
      "publishDate",
      "Publish date"
    ),
    expiryDate: v.date(
      body,
      "expiryDate",
      "Expiry date"
    ),
  };

  if (
    data.audience === "Specific Company" &&
    !data.company
  ) {
    throw new HttpError(
      400,
      "Please enter the company name for this audience."
    );
  }

  if (data.status !== "Draft" && !data.publishDate) {
    throw new HttpError(
      400,
      "Select a publish date for scheduled or published notifications."
    );
  }

  if (
    data.expiryDate &&
    data.publishDate &&
    data.expiryDate < data.publishDate
  ) {
    throw new HttpError(
      400,
      "Expiry date cannot be earlier than the publish date."
    );
  }

  if (
    data.status === "Published" &&
    data.publishDate > today()
  ) {
    throw new HttpError(
      400,
      "A future notification must be saved as Scheduled."
    );
  }

  data.createdBy = existing
    ? existing.created_by
    : req.user.name;

  return data;
}

async function findRow(id) {
  const notificationId = parseId(id);
  const row = await model.findById(notificationId);

  if (!row) {
    throw new HttpError(404, "Notification not found.");
  }

  return row;
}

// GET /api/notifications
const getAll = asyncHandler(async (req, res) => {
  const rows = await model.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
});

// GET /api/notifications/:id
const getById = asyncHandler(async (req, res) => {
  const row = await findRow(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
});

// POST /api/notifications
const create = asyncHandler(async (req, res) => {
  const data = readBody(req.body, null, req);

  const row = await model.create(data, now());

  await logActivity(
    req,
    "Create",
    "Notifications",
    `Created notification ${data.title}`
  );

  res.status(201).json({
    success: true,
    data: toJson(row),
  });
});

// PUT /api/notifications/:id
const update = asyncHandler(async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body, row, req);

  const updatedRow = await model.update(row.id, data);

  await logActivity(
    req,
    "Update",
    "Notifications",
    `Updated notification ${data.title}`
  );

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
});

// PATCH /api/notifications/:id/publish
const publish = asyncHandler(async (req, res) => {
  const row = await findRow(req.params.id);

  const expiryDate = row.expiry_date
    ? String(row.expiry_date).slice(0, 10)
    : null;

  if (expiryDate && expiryDate < today()) {
    throw new HttpError(
      400,
      "This notification has already expired. Change the expiry date first."
    );
  }

  const updatedRow = await model.publish(
    row.id,
    today()
  );

  await logActivity(
    req,
    "Update",
    "Notifications",
    `Published notification ${row.title}`
  );

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
});

// DELETE /api/notifications/:id
const remove = asyncHandler(async (req, res) => {
  const row = await findRow(req.params.id);

  await model.remove(row.id);

  await logActivity(
    req,
    "Delete",
    "Notifications",
    `Deleted notification ${row.title}`
  );

  res.json({ success: true });
});

module.exports = {
  asyncHandler,
  getAll,
  getById,
  create,
  update,
  publish,
  remove,
};
