// PROJECTS  ->  /api/projects

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatDate, now } = require("../lib/utils");

const router = express.Router();

const CATEGORY_OPTIONS = ["Web Application", "Mobile Application", "Website", "Desktop Application", "AI Solution", "Other"];
const STATUS_OPTIONS = ["Planning", "Development", "Testing", "Live", "On Hold", "Completed"];

// Database row -> JSON used by the Projects page
function toJson(row) {
  return {
    id: row.id,
    name: row.name,
    projectId: row.project_id,
    category: row.category,
    organization: row.organization,
    manager: row.manager,
    startDate: row.start_date || "",
    dueDate: row.due_date || "",
    status: row.status,
    progress: row.progress,
    technologies: row.technologies,
    description: row.description || "",
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    name: v.text(body, "name", "Project name", { required: true, max: 150 }),
    projectId: v.text(body, "projectId", "Project ID", { required: true, max: 60 }),
    category: v.oneOf(body, "category", "Category", CATEGORY_OPTIONS, "Web Application"),
    organization: v.text(body, "organization", "Organization / Client name", { required: true, max: 150 }),
    manager: v.text(body, "manager", "Project manager", { required: true, max: 150 }),
    startDate: v.date(body, "startDate", "Start date"),
    dueDate: v.date(body, "dueDate", "Due date"),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Planning"),
    progress: v.int(body, "progress", "Progress", { min: 0, max: 100 }),
    technologies: v.text(body, "technologies", "Technologies", { max: 500 }),
    description: v.text(body, "description", "Description", { max: 5000 }),
  };

  if (data.startDate && data.dueDate && data.dueDate < data.startDate) {
    throw new HttpError(400, "Due date cannot be earlier than the start date.");
  }

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM projects WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Project not found.");
  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [sameProjectId] = await db.query("SELECT id FROM projects WHERE project_id = ? AND id <> ?", [data.projectId, currentId]);
  if (sameProjectId) throw new HttpError(409, "This Project ID already exists. Please use another ID.");
}

// GET /api/projects
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM projects ORDER BY id DESC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/projects/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/projects
router.post("/", async (req, res) => {
  const data = readBody(req.body);
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO projects (
      name, project_id, category, organization, manager, start_date, due_date, status,
      progress, technologies, description, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.projectId,
      data.category,
      data.organization,
      data.manager,
      data.startDate,
      data.dueDate,
      data.status,
      data.progress,
      data.technologies,
      data.description,
      now(),
    ]
  );
  await logActivity(req, "Create", "Projects", `Created project ${data.name}`);
  res.status(201).json({ success: true, data: toJson(await findRow(result.insertId)) });
});

// PUT /api/projects/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE projects SET
      name = ?, project_id = ?, category = ?, organization = ?, manager = ?,
      start_date = ?, due_date = ?, status = ?, progress = ?, technologies = ?,
      description = ?
    WHERE id = ?`,
    [
      data.name,
      data.projectId,
      data.category,
      data.organization,
      data.manager,
      data.startDate,
      data.dueDate,
      data.status,
      data.progress,
      data.technologies,
      data.description,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Projects", `Updated project ${data.name}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/projects/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM projects WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Projects", `Deleted project ${row.name}`);
  res.json({ success: true });
});

module.exports = router;
