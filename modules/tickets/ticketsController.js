
const model = require("./ticketsModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { HttpError, parseId } = require("../../lib/utils");

const CATEGORY_OPTIONS = [
  "Technical Issue",
  "Bug Report",
  "Account Request",
  "Billing & Payment",
  "Feature Request",
  "How To",
  "Service Outage",
  "Other",
];

const PRIORITY_OPTIONS = ["Low", "Medium", "High", "Critical"];
const STATUS_OPTIONS = ["Pending", "Solved"];

function toDateString(value) {
  if (!value) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function toJson(row, comments = []) {
  return {
    id: row.id,
    ticketNo: `MK-TKT-${String(row.id).padStart(3, "0")}`,
    subject: row.subject,
    client: row.client,
    product: row.product,
    category: row.category,
    priority: row.priority,
    status: row.status,
    reportedBy: row.reported_by,
    assignedTo: row.assigned_to,
    createdDate: toDateString(row.created_date),
    dueDate: toDateString(row.due_date),
    description: row.description || "",
    resolution: row.resolution || "",
    comments: comments.map((comment) => ({
      id: comment.id,
      author: comment.author,
      date: toDateString(comment.comment_date),
      message: comment.message,
    })),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function readBody(body = {}) {
  const data = {
    subject: v.text(body, "subject", "Subject", {
      required: true,
      max: 255,
    }),
    client: v.text(body, "client", "Client", {
      required: true,
      max: 150,
    }),
    product: v.text(body, "product", "Product", {
      required: true,
      max: 150,
    }),
    category: v.oneOf(
      body,
      "category",
      "Category",
      CATEGORY_OPTIONS,
      "Technical Issue"
    ),
    priority: v.oneOf(
      body,
      "priority",
      "Priority",
      PRIORITY_OPTIONS,
      "Medium"
    ),
    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Pending"
    ),
    reportedBy:
      v.text(body, "reportedBy", "Reported by", { max: 150 }) ||
      "Mail Reviewer",
    assignedTo:
      v.text(body, "assignedTo", "Assigned to", { max: 150 }) ||
      "Super Admin",
    createdDate: v.date(body, "createdDate", "Created date", {
      required: true,
    }),
    dueDate: v.date(body, "dueDate", "Due date"),
    description: v.text(body, "description", "Description", {
      required: true,
      max: 10000,
    }),
    resolution: v.text(body, "resolution", "Resolution", {
      max: 10000,
    }),
  };

  if (data.dueDate && data.dueDate < data.createdDate) {
    throw new HttpError(
      400,
      "Due date cannot be earlier than the ticket creation date."
    );
  }

  if (data.status === "Solved" && !data.resolution.trim()) {
    throw new HttpError(
      400,
      "Enter Super Admin resolution notes to mark as Solved."
    );
  }

  return data;
}

async function loadTicket(id) {
  const row = await model.getById(id);
  const comments = await model.getComments(row.id);
  return toJson(row, comments);
}

async function getAll(req, res) {
  const { rows, comments } = await model.getAll();

  res.json({
    success: true,
    data: rows.map((row) =>
      toJson(
        row,
        comments.filter(
          (comment) => String(comment.ticket_id) === String(row.id)
        )
      )
    ),
  });
}

async function getById(req, res) {
  res.json({
    success: true,
    data: await loadTicket(req.params.id),
  });
}

async function create(req, res) {
  const data = readBody(req.body);
  const result = await model.create(data);

  await logActivity(
    req,
    "Create",
    "Support & Tickets",
    `Created ticket ${data.subject}`
  );

  res.status(201).json({
    success: true,
    data: await loadTicket(result.insertId),
  });
}

async function update(req, res) {
  const data = readBody(req.body);
  const id = await model.update(req.params.id, data);

  await logActivity(
    req,
    "Update",
    "Support & Tickets",
    `Updated ticket ${data.subject}`
  );

  res.json({
    success: true,
    data: await loadTicket(id),
  });
}

async function updateStatus(req, res) {
  const row = await model.findRow(req.params.id);
  const status = v.oneOf(
    req.body,
    "status",
    "Status",
    STATUS_OPTIONS
  );

  let resolution =
    v.text(req.body, "resolution", "Resolution", { max: 10000 }) ||
    row.resolution ||
    "";

  if (status === "Solved" && !resolution.trim()) {
    throw new HttpError(
      400,
      "Enter Super Admin resolution notes to mark as Solved."
    );
  }

  if (status === "Pending") {
    resolution = resolution || "";
  }

  await model.updateStatus(row.id, status, resolution);

  await logActivity(
    req,
    "Update",
    "Support & Tickets",
    `Changed ticket MK-TKT-${String(row.id).padStart(3, "0")} status to ${status}`
  );

  res.json({
    success: true,
    data: await loadTicket(row.id),
  });
}

async function addComment(req, res) {
  const message = v.text(req.body, "message", "Comment", {
    required: true,
    max: 10000,
  });

  const author =
    req.user?.name ||
    req.user?.full_name ||
    req.user?.username ||
    "Super Admin";

  const row = await model.addComment(
    req.params.id,
    author,
    message
  );

  await logActivity(
    req,
    "Update",
    "Support & Tickets",
    `Added internal note on MK-TKT-${String(row.id).padStart(3, "0")}`
  );

  res.status(201).json({
    success: true,
    data: await loadTicket(row.id),
  });
}

async function remove(req, res) {
  const row = await model.remove(req.params.id);

  await logActivity(
    req,
    "Delete",
    "Support & Tickets",
    `Deleted ticket ${row.subject}`
  );

  res.json({ success: true });
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  addComment,
  remove,
};
