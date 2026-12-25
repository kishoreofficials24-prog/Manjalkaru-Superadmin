
const contractsModel = require("./contractsModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  parseId,
  formatId,
  formatDate,
  now,
} = require("../../lib/utils");

const TYPE_OPTIONS = [
  "Software License",
  "Development Agreement",
  "Maintenance Agreement",
  "Service Agreement",
  "NDA",
  "Other",
];

const STATUS_OPTIONS = [
  "Draft",
  "Active",
  "Expiring Soon",
  "Expired",
  "Terminated",
];

function toJson(row) {
  return {
    id: formatId(row.id, "CTR"),
    title: row.title,
    client: row.client,
    type: row.contract_type,
    value: row.contract_value,
    startDate: row.start_date,
    endDate: row.end_date,
    renewalDate: row.renewal_date || "",
    status: row.status,
    documentReference: row.document_reference,
    notes: row.notes || "",
    createdAt: formatDate(row.created_at),
  };
}

function readBody(body = {}) {
  const data = {
    title: v.text(body, "title", "Contract title", {
      required: true,
      max: 200,
    }),
    client: v.text(body, "client", "Client", {
      required: true,
      max: 150,
    }),
    type: v.oneOf(
      body,
      "type",
      "Contract type",
      TYPE_OPTIONS,
      "Software License"
    ),
    value: v.money(body, "value", "Contract value", {
      required: true,
    }),
    startDate: v.date(body, "startDate", "Start date", {
      required: true,
    }),
    endDate: v.date(body, "endDate", "End date", {
      required: true,
    }),
    renewalDate: v.date(body, "renewalDate", "Renewal date"),
    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Draft"
    ),
    documentReference: v.text(
      body,
      "documentReference",
      "Document reference",
      { max: 255 }
    ),
    notes: v.text(body, "notes", "Notes", {
      max: 5000,
    }),
  };

  if (data.endDate < data.startDate) {
    throw new HttpError(
      400,
      "End date cannot be earlier than the start date."
    );
  }

  if (data.renewalDate && data.renewalDate < data.startDate) {
    throw new HttpError(
      400,
      "Renewal date cannot be earlier than the start date."
    );
  }

  return data;
}

async function findRow(id) {
  const parsedId = parseId(id, "CTR");
  const row = await contractsModel.findById(parsedId);

  if (!row) {
    throw new HttpError(404, "Contract not found.");
  }

  return row;
}

// GET /api/contracts
async function getAll(req, res) {
  const rows = await contractsModel.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
}

// GET /api/contracts/:id
async function getById(req, res) {
  const row = await findRow(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
}

// POST /api/contracts
async function create(req, res) {
  const data = readBody(req.body);

  const result = await contractsModel.create({
    ...data,
    createdAt: now(),
  });

  await logActivity(
    req,
    "Create",
    "Contracts",
    `Created contract ${data.title}`
  );

  const createdRow = await findRow(
    formatId(result.insertId, "CTR")
  );

  res.status(201).json({
    success: true,
    data: toJson(createdRow),
  });
}

// PUT /api/contracts/:id
async function update(req, res) {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);

  await contractsModel.update(row.id, data);

  await logActivity(
    req,
    "Update",
    "Contracts",
    `Updated contract ${data.title}`
  );

  const updatedRow = await findRow(req.params.id);

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
}

// PATCH /api/contracts/:id/status
async function updateStatus(req, res) {
  const row = await findRow(req.params.id);

  const status = v.oneOf(
    req.body,
    "status",
    "Status",
    STATUS_OPTIONS
  );

  await contractsModel.updateStatus(row.id, status);

  await logActivity(
    req,
    "Update",
    "Contracts",
    `Changed contract ${row.title} status to ${status}`
  );

  const updatedRow = await findRow(req.params.id);

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
}

// DELETE /api/contracts/:id
async function remove(req, res) {
  const row = await findRow(req.params.id);

  await contractsModel.remove(row.id);

  await logActivity(
    req,
    "Delete",
    "Contracts",
    `Deleted contract ${row.title}`
  );

  res.json({ success: true });
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
