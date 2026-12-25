// INTEGRATIONS  ->  /api/integrations
// Credentials are encrypted before saving and are never sent back to the browser.
const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { encrypt, sha256, randomToken } = require("../lib/security");
const { HttpError, parseId, now, today } = require("../lib/utils");

const router = express.Router();
const MODULE = "System Settings";

// Required fields of each service
const SERVICES = {
  "SMTP Email": ["host", "port", "username", "password", "fromEmail"],
  "WhatsApp Business": ["phoneNumberId", "businessId", "accessToken"],
  Razorpay: ["keyId", "keySecret", "webhookSecret"],
  Stripe: ["publishableKey", "secretKey", "webhookSecret"],
  "Google Drive": ["clientId", "clientSecret", "redirectUri"],
  "AWS S3": ["accessKeyId", "secretAccessKey", "bucketName", "region"],
  "Google Analytics": ["measurementId", "propertyId"],
};

const webhookJson = (row) => ({
  id: row.id,
  name: row.name,
  event: row.event_name,
  url: row.url,
  status: row.status,
});

const apiKeyJson = (row) => ({
  id: row.id,
  name: row.name,
  prefix: `${row.key_prefix}...`,
  created: row.created_date,
  status: row.status,
});

function readService(name) {
  if (!Object.hasOwn(SERVICES, name)) throw new HttpError(404, "Integration not found.");
  return SERVICES[name];
}

// GET /api/integrations - saved services, webhooks and API keys
router.get("/", async (req, res) => {
  const saved = await db.query("SELECT name FROM integrations");
  const webhooks = await db.query("SELECT * FROM webhooks ORDER BY id");
  const apiKeys = await db.query("SELECT * FROM api_keys ORDER BY id");
  res.json({
    success: true,
    data: {
      connected: saved.map((row) => row.name),
      webhooks: webhooks.map(webhookJson),
      apiKeys: apiKeys.map(apiKeyJson),
    },
  });
});

// PUT /api/integrations/services/:name   body: { field: value, ... }
router.put("/services/:name", async (req, res) => {
  const { name } = req.params;
  const values = {};
  for (const key of readService(name)) {
    values[key] = v.text(req.body, key, key, { required: true, max: 2000 });
  }
  await db.query(
    `INSERT INTO integrations (name, config_encrypted, updated_at) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE config_encrypted = VALUES(config_encrypted), updated_at = VALUES(updated_at)`,
    [name, encrypt(JSON.stringify(values)), now()]
  );
  await logActivity(req, "Update", MODULE, `Saved ${name} configuration`);
  res.json({ success: true });
});

// DELETE /api/integrations/services/:name
router.delete("/services/:name", async (req, res) => {
  readService(req.params.name);
  await db.query("DELETE FROM integrations WHERE name = ?", [req.params.name]);
  await logActivity(req, "Delete", MODULE, `Removed ${req.params.name} configuration`);
  res.json({ success: true });
});

// POST /api/integrations/webhooks   body: { name, event, url }
router.post("/webhooks", async (req, res) => {
  const name = v.text(req.body, "name", "Webhook name", { required: true, max: 150 });
  const event = v.text(req.body, "event", "Event", { required: true, max: 80 });
  const url = v.text(req.body, "url", "Webhook URL", { required: true, max: 500 });
  if (!URL.canParse(url)) throw new HttpError(400, "Enter a valid webhook URL.");
  if (new URL(url).protocol !== "https:") throw new HttpError(400, "Webhook URL must use HTTPS.");

  const result = await db.query("INSERT INTO webhooks (name, event_name, url, status) VALUES (?, ?, ?, 'Active')", [
    name,
    event,
    url,
  ]);
  await logActivity(req, "Create", MODULE, `Added webhook ${name}`);
  res.status(201).json({ success: true, data: { id: result.insertId, name, event, url, status: "Active" } });
});

// PATCH /api/integrations/webhooks/:id/status   body: { status }
router.patch("/webhooks/:id/status", async (req, res) => {
  const status = v.oneOf(req.body, "status", "Status", ["Active", "Inactive"]);
  const id = parseId(req.params.id);
  await db.query("UPDATE webhooks SET status = ? WHERE id = ?", [status, id]);
  const [row] = await db.query("SELECT * FROM webhooks WHERE id = ?", [id]);
  if (!row) throw new HttpError(404, "Webhook not found.");
  await logActivity(req, "Update", MODULE, `Changed webhook ${row.name} status to ${status}`);
  res.json({ success: true, data: webhookJson(row) });
});

// DELETE /api/integrations/webhooks/:id
router.delete("/webhooks/:id", async (req, res) => {
  const result = await db.query("DELETE FROM webhooks WHERE id = ?", [parseId(req.params.id)]);
  if (!result.affectedRows) throw new HttpError(404, "Webhook not found.");
  await logActivity(req, "Delete", MODULE, "Deleted a webhook");
  res.json({ success: true });
});

// POST /api/integrations/api-keys   body: { name }
// The full key is returned only this one time. MySQL keeps only its hash.
router.post("/api-keys", async (req, res) => {
  const name = v.text(req.body, "name", "API key name", { required: true, max: 150 });
  const key = `mk_live_${randomToken()}`;
  const result = await db.query(
    "INSERT INTO api_keys (name, key_prefix, key_hash, status, created_date) VALUES (?, ?, ?, 'Active', ?)",
    [name, key.slice(0, 14), sha256(key), today()]
  );
  await logActivity(req, "Create", MODULE, `Created API key ${name}`);
  const [row] = await db.query("SELECT * FROM api_keys WHERE id = ?", [result.insertId]);
  res.status(201).json({ success: true, data: { ...apiKeyJson(row), key } });
});

// PATCH /api/integrations/api-keys/:id/status   body: { status }
router.patch("/api-keys/:id/status", async (req, res) => {
  const status = v.oneOf(req.body, "status", "Status", ["Active", "Revoked"]);
  const id = parseId(req.params.id);
  await db.query("UPDATE api_keys SET status = ? WHERE id = ?", [status, id]);
  const [row] = await db.query("SELECT * FROM api_keys WHERE id = ?", [id]);
  if (!row) throw new HttpError(404, "API key not found.");
  await logActivity(req, "Update", MODULE, `Changed API key ${row.name} status to ${status}`);
  res.json({ success: true, data: apiKeyJson(row) });
});

// DELETE /api/integrations/api-keys/:id
router.delete("/api-keys/:id", async (req, res) => {
  const result = await db.query("DELETE FROM api_keys WHERE id = ?", [parseId(req.params.id)]);
  if (!result.affectedRows) throw new HttpError(404, "API key not found.");
  await logActivity(req, "Delete", MODULE, "Deleted an API key");
  res.json({ success: true });
});

module.exports = router;
