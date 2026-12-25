// LICENSE MANAGEMENT  ->  /api/licenses

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatDate, now, today } = require("../lib/utils");

const router = express.Router();

const LICENSE_TYPE_OPTIONS = ["Subscription", "Perpetual", "Trial"];
const STATUS_OPTIONS = ["Active", "Expired", "Suspended", "Revoked"];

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
    licenseKey: v.text(body, "licenseKey", "License key", { required: true, max: 100 }),
    client: v.text(body, "client", "Client", { required: true, max: 150 }),
    product: v.text(body, "product", "Product", { required: true, max: 150 }),
    plan: v.text(body, "plan", "Plan", { required: true, max: 100 }),
    licenseType: v.oneOf(body, "licenseType", "License type", LICENSE_TYPE_OPTIONS, "Subscription"),
    startDate: v.date(body, "startDate", "Start date", { required: true }),
    expiryDate: v.date(body, "expiryDate", "Expiry date"),
    activationLimit: v.int(body, "activationLimit", "Activation limit", { min: 1, max: 1000000 }),
    activatedDevices: v.int(body, "activatedDevices", "Activated devices", { min: 0, max: 1000000 }),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Active"),
    notes: v.text(body, "notes", "Notes", { max: 5000 }),
  };

  if (data.licenseType === "Perpetual") data.expiryDate = null;
  if (data.licenseType === "Subscription" && !data.expiryDate) {
    throw new HttpError(400, "Please enter an expiry date for subscription licenses.");
  }
  if (data.expiryDate && data.expiryDate < data.startDate) {
    throw new HttpError(400, "Expiry date cannot be earlier than the start date.");
  }
  if (data.activatedDevices > data.activationLimit) {
    throw new HttpError(400, "Activated devices cannot exceed the activation limit.");
  }

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM licenses WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "License not found.");
  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [sameLicenseKey] = await db.query("SELECT id FROM licenses WHERE license_key = ? AND id <> ?", [data.licenseKey, currentId]);
  if (sameLicenseKey) throw new HttpError(409, "This license key already exists.");
}

// GET /api/licenses
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM licenses ORDER BY id DESC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/licenses/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/licenses
router.post("/", async (req, res) => {
  const data = readBody(req.body);
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO licenses (
      license_key, client, product, plan_name, license_type, start_date, expiry_date,
      activation_limit, activated_devices, status, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.licenseKey,
      data.client,
      data.product,
      data.plan,
      data.licenseType,
      data.startDate,
      data.expiryDate,
      data.activationLimit,
      data.activatedDevices,
      data.status,
      data.notes,
      now(),
    ]
  );
  await logActivity(req, "Create", "License Management", `Created license ${data.licenseKey}`);
  res.status(201).json({ success: true, data: toJson(await findRow(result.insertId)) });
});

// PUT /api/licenses/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE licenses SET
      license_key = ?, client = ?, product = ?, plan_name = ?, license_type = ?,
      start_date = ?, expiry_date = ?, activation_limit = ?, activated_devices = ?,
      status = ?, notes = ?
    WHERE id = ?`,
    [
      data.licenseKey,
      data.client,
      data.product,
      data.plan,
      data.licenseType,
      data.startDate,
      data.expiryDate,
      data.activationLimit,
      data.activatedDevices,
      data.status,
      data.notes,
      row.id,
    ]
  );
  await logActivity(req, "Update", "License Management", `Updated license ${data.licenseKey}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/licenses/:id/status   body: { status }
router.patch("/:id/status", async (req, res) => {
  const row = await findRow(req.params.id);
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  await db.query("UPDATE licenses SET status = ? WHERE id = ?", [status, row.id]);
  await logActivity(req, "Update", "License Management", `Changed license ${row.license_key} status to ${status}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/licenses/:id/renew - adds one year from today or from the current expiry
router.patch("/:id/renew", async (req, res) => {
  const row = await findRow(req.params.id);
  if (row.license_type === "Perpetual") {
    throw new HttpError(400, "A perpetual license does not need renewal.");
  }
  const base = row.expiry_date && row.expiry_date > today() ? row.expiry_date : today();
  const next = new Date(`${base}T00:00:00Z`);
  next.setUTCFullYear(next.getUTCFullYear() + 1);
  const expiryDate = next.toISOString().slice(0, 10);

  await db.query("UPDATE licenses SET expiry_date = ?, status = 'Active' WHERE id = ?", [expiryDate, row.id]);
  await logActivity(req, "Update", "License Management", `Renewed license ${row.license_key} until ${expiryDate}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/licenses/:id/devices   body: { direction: "add" | "remove" }
router.patch("/:id/devices", async (req, res) => {
  const row = await findRow(req.params.id);
  const direction = v.oneOf(req.body, "direction", "Direction", ["add", "remove"]);

  // The condition is inside the UPDATE, so two quick clicks can never cross the limit.
  if (direction === "add") {
    await db.query(
      "UPDATE licenses SET activated_devices = activated_devices + 1 WHERE id = ? AND activated_devices < activation_limit",
      [row.id]
    );
  } else {
    await db.query(
      "UPDATE licenses SET activated_devices = activated_devices - 1 WHERE id = ? AND activated_devices > 0",
      [row.id]
    );
  }
  await logActivity(req, "Update", "License Management", `Device count (${direction}) for ${row.license_key}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/licenses/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM licenses WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "License Management", `Deleted license ${row.license_key}`);
  res.json({ success: true });
});

module.exports = router;
