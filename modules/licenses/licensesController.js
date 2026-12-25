
const model = require("./licensesModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  parseId,
  formatDate,
  now,
  today,
} = require("../../lib/utils");

const LICENSE_TYPE_OPTIONS = [
  "Subscription",
  "Perpetual",
  "Trial",
];

const STATUS_OPTIONS = [
  "Active",
  "Expired",
  "Suspended",
  "Revoked",
];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// Database row -> JSON used by the License Management page
function toJson(row) {
  return {
    id: row.id,
    licenseKey: row.license_key,
    client: row.client,
    product: row.product,
    plan: row.plan_name,
    licenseType: row.license_type,
    startDate: row.start_date,
    expiryDate: row.expiry_date || "",
    activationLimit: row.activation_limit,
    activatedDevices: row.activated_devices,
    status: row.status,
    notes: row.notes || "",
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    licenseKey: v.text(
      body,
      "licenseKey",
      "License key",
      { required: true, max: 100 }
    ),
    client: v.text(body, "client", "Client", {
      required: true,
      max: 150,
    }),
    product: v.text(body, "product", "Product", {
      required: true,
      max: 150,
    }),
    plan: v.text(body, "plan", "Plan", {
      required: true,
      max: 100,
    }),
    licenseType: v.oneOf(
      body,
      "licenseType",
      "License type",
      LICENSE_TYPE_OPTIONS,
      "Subscription"
    ),
    startDate: v.date(body, "startDate", "Start date", {
      required: true,
    }),
    expiryDate: v.date(body, "expiryDate", "Expiry date"),
    activationLimit: v.int(
      body,
      "activationLimit",
      "Activation limit",
      { min: 1, max: 1000000 }
    ),
    activatedDevices: v.int(
      body,
      "activatedDevices",
      "Activated devices",
      { min: 0, max: 1000000 }
    ),
    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Active"
    ),
    notes: v.text(body, "notes", "Notes", {
      max: 5000,
    }),
  };

  if (data.licenseType === "Perpetual") {
    data.expiryDate = null;
  }

  if (
    data.licenseType === "Subscription" &&
    !data.expiryDate
  ) {
    throw new HttpError(
      400,
      "Please enter an expiry date for subscription licenses."
    );
  }

  if (
    data.expiryDate &&
    data.expiryDate < data.startDate
  ) {
    throw new HttpError(
      400,
      "Expiry date cannot be earlier than the start date."
    );
  }

  if (data.activatedDevices > data.activationLimit) {
    throw new HttpError(
      400,
      "Activated devices cannot exceed the activation limit."
    );
  }

  return data;
}

async function checkDuplicates(data, currentId = 0) {
  const existing = await model.findByLicenseKey(
    data.licenseKey,
    currentId
  );

  if (existing) {
    throw new HttpError(
      409,
      "This license key already exists."
    );
  }
}

// GET /api/licenses
const getAll = asyncHandler(async (req, res) => {
  const rows = await model.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
});

// GET /api/licenses/:id
const getById = asyncHandler(async (req, res) => {
  const row = await model.findById(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
});

// POST /api/licenses
const create = asyncHandler(async (req, res) => {
  const data = readBody(req.body);

  await checkDuplicates(data);

  const row = await model.create(data, now());

  await logActivity(
    req,
    "Create",
    "License Management",
    `Created license ${data.licenseKey}`
  );

  res.status(201).json({
    success: true,
    data: toJson(row),
  });
});

// PUT /api/licenses/:id
const update = asyncHandler(async (req, res) => {
  const current = await model.findById(req.params.id);
  const data = readBody(req.body);

  await checkDuplicates(data, current.id);

  const row = await model.update(current.id, data);

  await logActivity(
    req,
    "Update",
    "License Management",
    `Updated license ${data.licenseKey}`
  );

  res.json({
    success: true,
    data: toJson(row),
  });
});

// PATCH /api/licenses/:id/status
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
    "License Management",
    `Changed license ${row.license_key} status to ${status}`
  );

  res.json({
    success: true,
    data: toJson(row),
  });
});

// PATCH /api/licenses/:id/renew
const renew = asyncHandler(async (req, res) => {
  const row = await model.findById(req.params.id);

  if (row.license_type === "Perpetual") {
    throw new HttpError(
      400,
      "A perpetual license does not need renewal."
    );
  }

  const currentExpiry = row.expiry_date
    ? String(row.expiry_date).slice(0, 10)
    : null;

  const base =
    currentExpiry && currentExpiry > today()
      ? currentExpiry
      : today();

  const next = new Date(`${base}T00:00:00Z`);
  next.setUTCFullYear(next.getUTCFullYear() + 1);

  const expiryDate = next.toISOString().slice(0, 10);

  const updated = await model.renew(row.id, expiryDate);

  await logActivity(
    req,
    "Update",
    "License Management",
    `Renewed license ${row.license_key} until ${expiryDate}`
  );

  res.json({
    success: true,
    data: toJson(updated),
  });
});

// PATCH /api/licenses/:id/devices
const updateDevices = asyncHandler(async (req, res) => {
  const current = await model.findById(req.params.id);

  const direction = v.oneOf(
    req.body,
    "direction",
    "Direction",
    ["add", "remove"]
  );

  const row = await model.updateDeviceCount(
    current.id,
    direction
  );

  await logActivity(
    req,
    "Update",
    "License Management",
    `Device count (${direction}) for ${row.license_key}`
  );

  res.json({
    success: true,
    data: toJson(row),
  });
});

// DELETE /api/licenses/:id
const remove = asyncHandler(async (req, res) => {
  const row = await model.remove(req.params.id);

  await logActivity(
    req,
    "Delete",
    "License Management",
    `Deleted license ${row.license_key}`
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
  renew,
  updateDevices,
  remove,
};
