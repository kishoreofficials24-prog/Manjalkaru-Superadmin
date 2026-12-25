// ORGANIZATIONS  ->  /api/organizations

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatDate, now } = require("../lib/utils");

const router = express.Router();

const STATUS_OPTIONS = ["Active", "Inactive"];

// Database row -> JSON used by the Organizations page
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

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    name: v.text(body, "name", "Organization name", { required: true, max: 150 }),
    contactPerson: v.text(body, "contactPerson", "Contact person", { required: true, max: 150 }),
    email: v.email(body, "email", "Email address", { required: true }),
    phone: v.text(body, "phone", "Phone number", { required: true, max: 30 }),
    website: v.text(body, "website", "Website", { max: 255 }),
    address: v.text(body, "address", "Address", { max: 5000 }),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Active"),
  };

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM organizations WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Organization not found.");
  return row;
}

// GET /api/organizations
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM organizations ORDER BY id DESC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/organizations/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/organizations
router.post("/", async (req, res) => {
  const data = readBody(req.body);

  const result = await db.query(
    `INSERT INTO organizations (
      name, contact_person, email, phone, website, address, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.contactPerson,
      data.email,
      data.phone,
      data.website,
      data.address,
      data.status,
      now(),
    ]
  );
  await logActivity(req, "Create", "Organizations", `Created organization ${data.name}`);
  res.status(201).json({ success: true, data: toJson(await findRow(result.insertId)) });
});

// PUT /api/organizations/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);

  await db.query(
    `UPDATE organizations SET
      name = ?, contact_person = ?, email = ?, phone = ?, website = ?, address = ?,
      status = ?
    WHERE id = ?`,
    [
      data.name,
      data.contactPerson,
      data.email,
      data.phone,
      data.website,
      data.address,
      data.status,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Organizations", `Updated organization ${data.name}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/organizations/:id/status   body: { status }
router.patch("/:id/status", async (req, res) => {
  const row = await findRow(req.params.id);
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  await db.query("UPDATE organizations SET status = ? WHERE id = ?", [status, row.id]);
  await logActivity(req, "Update", "Organizations", `Changed organization ${row.name} status to ${status}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/organizations/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM organizations WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Organizations", `Deleted organization ${row.name}`);
  res.json({ success: true });
});

module.exports = router;
