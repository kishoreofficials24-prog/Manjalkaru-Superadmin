// Writes one row to activity_logs. A log failure never breaks the main action.
const db = require("./db");
const { now } = require("./utils");

const clientIp = (req) => {
  const ip = String(req.ip || "").replace(/^::ffff:/, "");
  return ip === "::1" ? "127.0.0.1" : ip;
};

async function logActivity(req, action, module, description, status = "Success") {
  try {
    await db.query(
      `INSERT INTO activity_logs
        (user_name, role, action, module, description, ip_address, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user?.name || "Unknown",
        req.user?.role || "Guest",
        action,
        module,
        description,
        clientIp(req),
        status,
        now(),
      ]
    );
  } catch (error) {
    console.error("Activity log failed:", error.message);
  }
}

module.exports = { logActivity, clientIp };
