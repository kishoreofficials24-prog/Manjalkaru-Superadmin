
const clientsModel = require("./clientsModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  parseId,
  formatId,
  formatDate,
  now,
} = require("../../lib/utils");

const STATUS_OPTIONS = ["Active", "Inactive", "Suspended"];

// Database row -> Clients page JSON
function toJson(row) {
  return {
    id: formatId(row.id, "CL"),
    companyName: row.company_name,
    organization: row.organization,
    contactPerson: row.contact_person,
    email: row.email,
    phone: row.phone,
    website: row.website,
    product: row.product,
    address: row.address || "",
    status: row.status,
    createdAt: formatDate(row.created_at),
  };
}

// Validate request body
function readBody(body = {}) {
  return {
    companyName: v.text(body, "companyName", "Client company name", {
      required: true,
      max: 150,
    }),
    organization: v.text(body, "organization", "Organization name", {
      required: true,
      max: 150,
    }),
    contactPerson: v.text(body, "contactPerson", "Contact person", {
      required: true,
      max: 150,
    }),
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
    product: v.text(body, "product", "Product", {
      max: 150,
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
  const parsedId = parseId(id, "CL");
  const row = await clientsModel.findById(parsedId);

  if (!row) {
    throw new HttpError(404, "Client not found.");
  }

  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const existing = await clientsModel.findByEmail(
    data.email,
    currentId
  );

  if (existing) {
    throw new HttpError(
      409,
      "A client with this email already exists."
    );
  }
}

// GET /api/clients
async function getAll(req, res) {
  const rows = await clientsModel.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
}

// GET /api/clients/:id
async function getById(req, res) {
  const row = await findRow(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
}

// POST /api/clients
async function create(req, res) {
  const data = readBody(req.body);

  await checkDuplicates(data);

  const result = await clientsModel.create({
    ...data,
    createdAt: now(),
  });

  await logActivity(
    req,
    "Create",
    "Clients",
    `Created client ${data.companyName}`
  );

  const createdRow = await findRow(
    formatId(result.insertId, "CL")
  );

  res.status(201).json({
    success: true,
    data: toJson(createdRow),
  });
}

// PUT /api/clients/:id
async function update(req, res) {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);

  await checkDuplicates(data, row.id);
  await clientsModel.update(row.id, data);

  await logActivity(
    req,
    "Update",
    "Clients",
    `Updated client ${data.companyName}`
  );

  const updatedRow = await findRow(req.params.id);

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
}

// PATCH /api/clients/:id/status
async function updateStatus(req, res) {
  const row = await findRow(req.params.id);

  const status = v.oneOf(
    req.body,
    "status",
    "Status",
    STATUS_OPTIONS
  );

  await clientsModel.updateStatus(row.id, status);

  await logActivity(
    req,
    "Update",
    "Clients",
    `Changed client ${row.company_name} status to ${status}`
  );

  const updatedRow = await findRow(req.params.id);

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
}

// DELETE /api/clients/:id
async function remove(req, res) {
  const row = await findRow(req.params.id);

  await clientsModel.remove(row.id);

  await logActivity(
    req,
    "Delete",
    "Clients",
    `Deleted client ${row.company_name}`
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
