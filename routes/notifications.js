// NOTIFICATIONS  ->  /api/notifications

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatDate, now, today } = require("../lib/utils");

const router = express.Router();

const CATEGORY_OPTIONS = ["Announcement", "System Alert", "Product Update", "Reminder", "Payment", "General"];
const AUDIENCE_OPTIONS = ["All Employees", "Admins", "Team Leads", "Developers", "All Clients", "Specific Company", "Everyone"];
const PRIORITY_OPTIONS = ["Normal", "Important", "Urgent"];
const STATUS_OPTIONS = ["Draft", "Published", "Scheduled", "Expired"];

// Database row -> JSON used by the Notifications page
function toJson(row) {
  return {
    id: row.id,
    title: row.title,
    message: row.message || "",
    category: row.category,
    audience: row.audience,
    company: row.company,
    priority: row.priority,
    status: row.status,
    createdDate: row.created_date,
    publishDate: row.publish_date || "",
    expiryDate: row.expiry_date || "",
    createdBy: row.created_by,
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}, existing, req) {
  const data = {
    title: v.text(body, "title", "Title", { required: true, max: 200 }),
    message: v.text(body, "message", "Message", { required: true, max: 5000 }),
    category: v.oneOf(body, "category", "Category", CATEGORY_OPTIONS, "Announcement"),
    audience: v.oneOf(body, "audience", "Audience", AUDIENCE_OPTIONS, "All Employees"),
    company: v.text(body, "company", "Company", { max: 150 }),
    priority: v.oneOf(body, "priority", "Priority", PRIORITY_OPTIONS, "Normal"),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Draft"),
    createdDate: v.date(body, "createdDate", "Created date", { required: true }),
    publishDate: v.date(body, "publishDate", "Publish date"),
    expiryDate: v.date(body, "expiryDate", "Expiry date"),
  };

  if (data.audience === "Specific Company" && !data.company) {
    throw new HttpError(400, "Please enter the company name for this audience.");
  }
  if (data.status !== "Draft" && !data.publishDate) {
    throw new HttpError(400, "Select a publish date for scheduled or published notifications.");
  }
  if (data.expiryDate && data.publishDate && data.expiryDate < data.publishDate) {
    throw new HttpError(400, "Expiry date cannot be earlier than the publish date.");
  }
  if (data.status === "Published" && data.publishDate > today()) {
    throw new HttpError(400, "A future notification must be saved as Scheduled.");
  }
  data.createdBy = existing ? existing.created_by : req.user.name;

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM notifications WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Notification not found.");
  return row;
}

// GET /api/notifications
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM notifications ORDER BY id DESC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/notifications/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/notifications
router.post("/", async (req, res) => {
  const data = readBody(req.body, null, req);

  const result = await db.query(
    `INSERT INTO notifications (
      title, message, category, audience, company, priority, status, created_date,
      publish_date, expiry_date, created_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.title,
      data.message,
      data.category,
      data.audience,
      data.company,
      data.priority,
      data.status,
      data.createdDate,
      data.publishDate,
      data.expiryDate,
      data.createdBy,
      now(),
    ]
  );
  await logActivity(req, "Create", "Notifications", `Created notification ${data.title}`);
  res.status(201).json({ success: true, data: toJson(await findRow(result.insertId)) });
});

// PUT /api/notifications/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body, row, req);

  await db.query(
    `UPDATE notifications SET
      title = ?, message = ?, category = ?, audience = ?, company = ?, priority = ?,
      status = ?, created_date = ?, publish_date = ?, expiry_date = ?, created_by = ?
    WHERE id = ?`,
    [
      data.title,
      data.message,
      data.category,
      data.audience,
      data.company,
      data.priority,
      data.status,
      data.createdDate,
      data.publishDate,
      data.expiryDate,
      data.createdBy,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Notifications", `Updated notification ${data.title}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/notifications/:id/publish
router.patch("/:id/publish", async (req, res) => {
  const row = await findRow(req.params.id);
  if (row.expiry_date && row.expiry_date < today()) {
    throw new HttpError(400, "This notification has already expired. Change the expiry date first.");
  }
  await db.query("UPDATE notifications SET status = 'Published', publish_date = ? WHERE id = ?", [today(), row.id]);
  await logActivity(req, "Update", "Notifications", `Published notification ${row.title}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/notifications/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM notifications WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Notifications", `Deleted notification ${row.title}`);
  res.json({ success: true });
});

module.exports = router;
