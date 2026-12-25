// CLIENTS  ->  /api/clients

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatId, formatDate, now } = require("../lib/utils");

const router = express.Router();

const STATUS_OPTIONS = ["Active", "Inactive", "Suspended"];

// Database row -> JSON used by the Clients page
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

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    companyName: v.text(body, "companyName", "Client company name", { required: true, max: 150 }),
    organization: v.text(body, "organization", "Organization name", { required: true, max: 150 }),
    contactPerson: v.text(body, "contactPerson", "Contact person", { required: true, max: 150 }),
    email: v.email(body, "email", "Email address", { required: true }),
    phone: v.text(body, "phone", "Phone number", { required: true, max: 30 }),
    website: v.text(body, "website", "Website", { max: 255 }),
    product: v.text(body, "product", "Product", { max: 150 }),
    address: v.text(body, "address", "Address", { max: 5000 }),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Active"),
  };

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM clients WHERE id = ?", [parseId(id, "CL")]);
  if (!row) throw new HttpError(404, "Client not found.");
  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [sameEmail] = await db.query("SELECT id FROM clients WHERE email = ? AND id <> ?", [data.email, currentId]);
  if (sameEmail) throw new HttpError(409, "A client with this email already exists.");
}

// GET /api/clients
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM clients ORDER BY id ASC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/clients/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/clients
router.post("/", async (req, res) => {
  const data = readBody(req.body);
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO clients (
      company_name, organization, contact_person, email, phone, website, product, address,
      status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.companyName,
      data.organization,
      data.contactPerson,
      data.email,
      data.phone,
      data.website,
      data.product,
      data.address,
      data.status,
      now(),
    ]
  );
  await logActivity(req, "Create", "Clients", `Created client ${data.companyName}`);
  res.status(201).json({ success: true, data: toJson(await findRow(formatId(result.insertId, "CL"))) });
});

// PUT /api/clients/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE clients SET
      company_name = ?, organization = ?, contact_person = ?, email = ?, phone = ?,
      website = ?, product = ?, address = ?, status = ?
    WHERE id = ?`,
    [
      data.companyName,
      data.organization,
      data.contactPerson,
      data.email,
      data.phone,
      data.website,
      data.product,
      data.address,
      data.status,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Clients", `Updated client ${data.companyName}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/clients/:id/status   body: { status }
router.patch("/:id/status", async (req, res) => {
  const row = await findRow(req.params.id);
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  await db.query("UPDATE clients SET status = ? WHERE id = ?", [status, row.id]);
  await logActivity(req, "Update", "Clients", `Changed client ${row.company_name} status to ${status}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/clients/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM clients WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Clients", `Deleted client ${row.company_name}`);
  res.json({ success: true });
});

module.exports = router;
