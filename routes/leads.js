// LEADS  ->  /api/leads

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatId, formatDate, now } = require("../lib/utils");

const router = express.Router();

const STATUS_OPTIONS = ["New", "Contacted", "Qualified", "Proposal", "Won", "Lost"];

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
  const data = {
    company: v.text(body, "company", "Company", { required: true, max: 150 }),
    contactPerson: v.text(body, "contactPerson", "Contact person", { required: true, max: 150 }),
    email: v.email(body, "email", "Email address", { required: true }),
    phone: v.text(body, "phone", "Phone number", { required: true, max: 30 }),
    location: v.text(body, "location", "Location", { max: 150 }),
    source: v.text(body, "source", "Source", { max: 60 }) || "Website",
    product: v.text(body, "product", "Product", { max: 150 }),
    estimatedValue: v.money(body, "estimatedValue", "Estimated deal value"),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "New"),
    followUpDate: v.date(body, "followUpDate", "Follow-up date"),
    notes: v.text(body, "notes", "Notes", { max: 5000 }),
  };

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM leads WHERE id = ?", [parseId(id, "LD")]);
  if (!row) throw new HttpError(404, "Lead not found.");
  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [sameEmail] = await db.query("SELECT id FROM leads WHERE email = ? AND id <> ?", [data.email, currentId]);
  if (sameEmail) throw new HttpError(409, "A lead with this email address already exists.");
}

// GET /api/leads
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM leads ORDER BY id ASC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/leads/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/leads
router.post("/", async (req, res) => {
  const data = readBody(req.body);
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO leads (
      company, contact_person, email, phone, location, source, product, estimated_value,
      status, follow_up_date, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.company,
      data.contactPerson,
      data.email,
      data.phone,
      data.location,
      data.source,
      data.product,
      data.estimatedValue,
      data.status,
      data.followUpDate,
      data.notes,
      now(),
    ]
  );
  await logActivity(req, "Create", "Leads", `Created lead ${data.company}`);
  res.status(201).json({ success: true, data: toJson(await findRow(formatId(result.insertId, "LD"))) });
});

// PUT /api/leads/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE leads SET
      company = ?, contact_person = ?, email = ?, phone = ?, location = ?, source = ?,
      product = ?, estimated_value = ?, status = ?, follow_up_date = ?, notes = ?
    WHERE id = ?`,
    [
      data.company,
      data.contactPerson,
      data.email,
      data.phone,
      data.location,
      data.source,
      data.product,
      data.estimatedValue,
      data.status,
      data.followUpDate,
      data.notes,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Leads", `Updated lead ${data.company}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/leads/:id/status   body: { status }
router.patch("/:id/status", async (req, res) => {
  const row = await findRow(req.params.id);
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  await db.query("UPDATE leads SET status = ? WHERE id = ?", [status, row.id]);
  await logActivity(req, "Update", "Leads", `Changed lead ${row.company} status to ${status}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/leads/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM leads WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Leads", `Deleted lead ${row.company}`);
  res.json({ success: true });
});

module.exports = router;
