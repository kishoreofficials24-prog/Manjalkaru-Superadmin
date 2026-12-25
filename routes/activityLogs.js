// ACTIVITY LOGS  ->  /api/activity-logs   (read only)
const express = require("express");
const db = require("../lib/db");

const router = express.Router();

// GET /api/activity-logs - latest 2000 records
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM activity_logs ORDER BY id DESC LIMIT 2000");
  res.json({
    success: true,
    data: rows.map((row) => ({
      id: row.id,
      activityId: `MK-LOG-${String(row.id).padStart(3, "0")}`,
      user: row.user_name,
      role: row.role,
      action: row.action,
      module: row.module,
      description: row.description || "",
      date: row.created_at.slice(0, 10),
      time: row.created_at.slice(11, 19),
      ipAddress: row.ip_address,
      status: row.status,
    })),
  });
});

module.exports = router;
