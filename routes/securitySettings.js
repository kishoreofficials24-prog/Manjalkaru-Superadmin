// SECURITY SETTINGS  ->  /api/settings/security
const express = require("express");
const net = require("net");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity, clientIp } = require("../lib/activity");
const { HttpError, parseId } = require("../lib/utils");
const { DEFAULTS, writeRaw, getSettings, cleanSettings, checkRange } = require("../lib/settings");

const router = express.Router();
const MODULE = "System Settings";

const readIps = () => db.query("SELECT id, address, label, status FROM allowed_ips ORDER BY id");

async function respond(req, res) {
  res.json({
    success: true,
    data: { settings: await getSettings("security"), ips: await readIps(), currentIp: clientIp(req) },
  });
}

// Stops the admin from locking himself out.
function checkOwnIp(req, ips) {
  const ip = clientIp(req);
  if (!ips.some((item) => item.address === ip && item.status === "Active")) {
    throw new HttpError(400, `Your current IP address (${ip}) must stay in the allowlist while IP restriction is on.`);
  }
}

// GET /api/settings/security
router.get("/", (req, res) => respond(req, res));

// PUT /api/settings/security
router.put("/", async (req, res) => {
  const settings = cleanSettings("security", req.body);
  checkRange(settings, "minPasswordLength", 8, 32, "Password length must be between 8 and 32 characters.");
  checkRange(settings, "maxLoginAttempts", 1, 20, "Login attempts must be between 1 and 20.");
  checkRange(settings, "lockoutDuration", 1, 1440, "Lockout duration must be between 1 and 1440 minutes.");
  checkRange(settings, "sessionTimeout", 5, 1440, "Session timeout must be between 5 and 1440 minutes.");
  checkRange(settings, "maxConcurrentSessions", 1, 100, "Concurrent sessions must be between 1 and 100.");
  if (settings.restrictByIP) checkOwnIp(req, await readIps());

  await writeRaw("security", settings);
  await logActivity(req, "Update", MODULE, "Updated security settings");
  await respond(req, res);
});

// POST /api/settings/security/ips   body: { address, label }
router.post("/ips", async (req, res) => {
  const address = v.text(req.body, "address", "IP address", { required: true, max: 45 });
  const label = v.text(req.body, "label", "Label", { max: 150 }) || "Custom IP";
  if (net.isIP(address) !== 4) throw new HttpError(400, "Enter a valid IPv4 address.");
  const [same] = await db.query("SELECT id FROM allowed_ips WHERE address = ?", [address]);
  if (same) throw new HttpError(409, "This IP address is already in the allowlist.");

  await db.query("INSERT INTO allowed_ips (address, label, status) VALUES (?, ?, 'Active')", [address, label]);
  await logActivity(req, "Create", MODULE, `Added ${address} to the IP allowlist`);
  await respond(req, res);
});

// DELETE /api/settings/security/ips/:id
router.delete("/ips/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const ips = await readIps();
  const row = ips.find((item) => item.id === id);
  if (!row) throw new HttpError(404, "IP address not found.");
  if ((await getSettings("security")).restrictByIP) checkOwnIp(req, ips.filter((item) => item.id !== id));

  await db.query("DELETE FROM allowed_ips WHERE id = ?", [id]);
  await logActivity(req, "Delete", MODULE, `Removed ${row.address} from the IP allowlist`);
  await respond(req, res);
});

// POST /api/settings/security/reset
router.post("/reset", async (req, res) => {
  await writeRaw("security", DEFAULTS.security);
  await db.query("DELETE FROM allowed_ips");
  await logActivity(req, "Update", MODULE, "Reset security settings");
  await respond(req, res);
});

module.exports = router;
