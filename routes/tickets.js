// SUPPORT & TICKETS  ->  /api/tickets

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatDate, now, today } = require("../lib/utils");

const router = express.Router();

const CATEGORY_OPTIONS = ["Technical Issue", "Bug Report", "Account Request", "Billing & Payment", "Feature Request", "How To", "Service Outage", "Other"];
const PRIORITY_OPTIONS = ["Low", "Medium", "High", "Critical"];
const STATUS_OPTIONS = ["Open", "In Progress", "Waiting", "Resolved", "Closed"];

// Database row -> JSON used by the Support & Tickets page
function toJson(row, comments = []) {
  return {
    id: row.id,
    subject: row.subject,
    client: row.client,
    product: row.product,
    category: row.category,
    priority: row.priority,
    status: row.status,
    assignedTo: row.assigned_to,
    createdDate: row.created_date,
    dueDate: row.due_date || "",
    description: row.description || "",
    resolution: row.resolution || "",
    ticketNo: `MK-TKT-${String(row.id).padStart(3, "0")}`,
    comments,
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    subject: v.text(body, "subject", "Subject", { required: true, max: 255 }),
    client: v.text(body, "client", "Client", { required: true, max: 150 }),
    product: v.text(body, "product", "Product", { required: true, max: 150 }),
    category: v.oneOf(body, "category", "Category", CATEGORY_OPTIONS, "Technical Issue"),
    priority: v.oneOf(body, "priority", "Priority", PRIORITY_OPTIONS, "Medium"),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Open"),
    assignedTo: v.text(body, "assignedTo", "Assigned staff", { max: 150 }),
    createdDate: v.date(body, "createdDate", "Created date", { required: true }),
    dueDate: v.date(body, "dueDate", "Due date"),
    description: v.text(body, "description", "Description", { required: true, max: 5000 }),
    resolution: v.text(body, "resolution", "Resolution notes", { max: 5000 }),
  };

  if (data.dueDate && data.dueDate < data.createdDate) {
    throw new HttpError(400, "Due date cannot be earlier than the ticket creation date.");
  }
  if (["Resolved", "Closed"].includes(data.status) && !data.resolution) {
    throw new HttpError(400, "Add resolution notes before resolving or closing a ticket.");
  }

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM tickets WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Ticket not found.");
  return row;
}

const commentJson = (row) => ({
  id: row.id,
  author: row.author,
  date: row.comment_date,
  message: row.message,
});

async function loadTicket(id) {
  const row = await findRow(id);
  const comments = await db.query("SELECT * FROM ticket_comments WHERE ticket_id = ? ORDER BY id", [row.id]);
  return toJson(row, comments.map(commentJson));
}

// GET /api/tickets
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM tickets ORDER BY id DESC");
  const comments = await db.query("SELECT * FROM ticket_comments ORDER BY id");
  res.json({
    success: true,
    data: rows.map((row) =>
      toJson(row, comments.filter((item) => item.ticket_id === row.id).map(commentJson))
    ),
  });
});

// GET /api/tickets/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: await loadTicket(req.params.id) });
});

// POST /api/tickets
router.post("/", async (req, res) => {
  const data = readBody(req.body);

  const result = await db.query(
    `INSERT INTO tickets (
      subject, client, product, category, priority, status, assigned_to, created_date,
      due_date, description, resolution, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.subject,
      data.client,
      data.product,
      data.category,
      data.priority,
      data.status,
      data.assignedTo,
      data.createdDate,
      data.dueDate,
      data.description,
      data.resolution,
      now(),
    ]
  );
  await logActivity(req, "Create", "Support & Tickets", `Created ticket ${data.subject}`);
  res.status(201).json({ success: true, data: await loadTicket(result.insertId) });
});

// PUT /api/tickets/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);

  await db.query(
    `UPDATE tickets SET
      subject = ?, client = ?, product = ?, category = ?, priority = ?, status = ?,
      assigned_to = ?, created_date = ?, due_date = ?, description = ?, resolution = ?
    WHERE id = ?`,
    [
      data.subject,
      data.client,
      data.product,
      data.category,
      data.priority,
      data.status,
      data.assignedTo,
      data.createdDate,
      data.dueDate,
      data.description,
      data.resolution,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Support & Tickets", `Updated ticket ${data.subject}`);
  res.json({ success: true, data: await loadTicket(req.params.id) });
});

// PATCH /api/tickets/:id/status   body: { status, resolution }
router.patch("/:id/status", async (req, res) => {
  const row = await findRow(req.params.id);
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  const resolution = v.text(req.body, "resolution", "Resolution notes", { max: 5000 }) || row.resolution;
  if (["Resolved", "Closed"].includes(status) && !resolution) {
    throw new HttpError(400, "Add resolution notes before resolving or closing a ticket.");
  }
  await db.query("UPDATE tickets SET status = ?, resolution = ? WHERE id = ?", [status, resolution, row.id]);
  await logActivity(req, "Update", "Support & Tickets", `Changed ticket ${toJson(row).ticketNo} status from ${row.status} to ${status}`);
  res.json({ success: true, data: await loadTicket(req.params.id) });
});

// POST /api/tickets/:id/comments   body: { message }
router.post("/:id/comments", async (req, res) => {
  const row = await findRow(req.params.id);
  const message = v.text(req.body, "message", "Comment", { required: true, max: 5000 });
  await db.query(
    "INSERT INTO ticket_comments (ticket_id, author, message, comment_date) VALUES (?, ?, ?, ?)",
    [row.id, req.user.name, message, today()]
  );
  await logActivity(req, "Update", "Support & Tickets", `Added comment on ${toJson(row).ticketNo}`);
  res.status(201).json({ success: true, data: await loadTicket(req.params.id) });
});

// DELETE /api/tickets/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM tickets WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Support & Tickets", `Deleted ticket ${row.subject}`);
  res.json({ success: true });
});

module.exports = router;
