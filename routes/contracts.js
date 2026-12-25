// CONTRACTS  ->  /api/contracts

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatId, formatDate, now } = require("../lib/utils");

const router = express.Router();

const TYPE_OPTIONS = ["Software License", "Development Agreement", "Maintenance Agreement", "Service Agreement", "NDA", "Other"];
const STATUS_OPTIONS = ["Draft", "Active", "Expiring Soon", "Expired", "Terminated"];

// Database row -> JSON used by the Contracts page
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

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    title: v.text(body, "title", "Contract title", { required: true, max: 200 }),
    client: v.text(body, "client", "Client", { required: true, max: 150 }),
    type: v.oneOf(body, "type", "Contract type", TYPE_OPTIONS, "Software License"),
    value: v.money(body, "value", "Contract value", { required: true }),
    startDate: v.date(body, "startDate", "Start date", { required: true }),
    endDate: v.date(body, "endDate", "End date", { required: true }),
    renewalDate: v.date(body, "renewalDate", "Renewal date"),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Draft"),
    documentReference: v.text(body, "documentReference", "Document reference", { max: 255 }),
    notes: v.text(body, "notes", "Notes", { max: 5000 }),
  };

  if (data.endDate < data.startDate) {
    throw new HttpError(400, "End date cannot be earlier than the start date.");
  }
  if (data.renewalDate && data.renewalDate < data.startDate) {
    throw new HttpError(400, "Renewal date cannot be earlier than the start date.");
  }

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM contracts WHERE id = ?", [parseId(id, "CTR")]);
  if (!row) throw new HttpError(404, "Contract not found.");
  return row;
}

// GET /api/contracts
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM contracts ORDER BY id ASC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/contracts/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/contracts
router.post("/", async (req, res) => {
  const data = readBody(req.body);

  const result = await db.query(
    `INSERT INTO contracts (
      title, client, contract_type, contract_value, start_date, end_date, renewal_date,
      status, document_reference, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.title,
      data.client,
      data.type,
      data.value,
      data.startDate,
      data.endDate,
      data.renewalDate,
      data.status,
      data.documentReference,
      data.notes,
      now(),
    ]
  );
  await logActivity(req, "Create", "Contracts", `Created contract ${data.title}`);
  res.status(201).json({ success: true, data: toJson(await findRow(formatId(result.insertId, "CTR"))) });
});

// PUT /api/contracts/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);

  await db.query(
    `UPDATE contracts SET
      title = ?, client = ?, contract_type = ?, contract_value = ?, start_date = ?,
      end_date = ?, renewal_date = ?, status = ?, document_reference = ?, notes = ?
    WHERE id = ?`,
    [
      data.title,
      data.client,
      data.type,
      data.value,
      data.startDate,
      data.endDate,
      data.renewalDate,
      data.status,
      data.documentReference,
      data.notes,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Contracts", `Updated contract ${data.title}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/contracts/:id/status   body: { status }
router.patch("/:id/status", async (req, res) => {
  const row = await findRow(req.params.id);
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  await db.query("UPDATE contracts SET status = ? WHERE id = ?", [status, row.id]);
  await logActivity(req, "Update", "Contracts", `Changed contract ${row.title} status to ${status}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/contracts/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM contracts WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Contracts", `Deleted contract ${row.title}`);
  res.json({ success: true });
});

module.exports = router;
