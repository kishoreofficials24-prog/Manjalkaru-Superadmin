// ROLES & PERMISSIONS  ->  /api/roles
const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { MODULES, PERMISSION_TYPES } = require("../lib/roles");
const { HttpError, parseId, now } = require("../lib/utils");

const router = express.Router();
const STATUS_OPTIONS = ["Active", "Inactive"];

function toJson(row) {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description || "",
    category: row.category,
    status: row.status,
    protected: Boolean(row.is_protected),
    permissions: JSON.parse(row.permissions),
  };
}

function readBody(body = {}) {
  const permissions = {};
  for (const module of MODULES) {
    permissions[module] = {};
    for (const type of PERMISSION_TYPES) {
      permissions[module][type] = body.permissions?.[module]?.[type] === true;
    }
  }
  return {
    name: v.text(body, "name", "Role name", { required: true, max: 100 }),
    code: v.text(body, "code", "Role code", { required: true, max: 100 }).toUpperCase().replace(/\s+/g, "_"),
    description: v.text(body, "description", "Description", { max: 5000 }),
    category: v.text(body, "category", "Category", { max: 40 }) || "Custom",
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Active"),
    permissions,
  };
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM roles WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Role not found.");
  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [same] = await db.query("SELECT id FROM roles WHERE code = ? AND id <> ?", [data.code, currentId]);
  if (same) throw new HttpError(409, "This role code already exists.");
}

// GET /api/roles
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM roles ORDER BY id");
  res.json({ success: true, data: rows.map(toJson) });
});

// GET /api/roles/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/roles
router.post("/", async (req, res) => {
  const data = readBody(req.body);
  await checkDuplicates(data);
  const result = await db.query(
    `INSERT INTO roles (name, code, description, category, status, is_protected, permissions, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
    [data.name, data.code, data.description, data.category, data.status, JSON.stringify(data.permissions), now()]
  );
  await logActivity(req, "Create", "Roles & Permissions", `Created role ${data.name}`);
  res.status(201).json({ success: true, data: toJson(await findRow(result.insertId)) });
});

// PUT /api/roles/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);
  if (row.code === "SUPER_ADMIN") {
    throw new HttpError(400, "The Super Admin role always has full access and cannot be edited.");
  }
  if (row.is_protected) {
    data.code = row.code;
    data.status = row.status;
  }
  await checkDuplicates(data, row.id);
  await db.query(
    "UPDATE roles SET name = ?, code = ?, description = ?, category = ?, status = ?, permissions = ? WHERE id = ?",
    [data.name, data.code, data.description, data.category, data.status, JSON.stringify(data.permissions), row.id]
  );
  await logActivity(req, "Update", "Roles & Permissions", `Updated role ${data.name}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/roles/:id/status   body: { status }
router.patch("/:id/status", async (req, res) => {
  const row = await findRow(req.params.id);
  if (row.is_protected) throw new HttpError(400, "Protected system roles cannot be deactivated here.");
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  await db.query("UPDATE roles SET status = ? WHERE id = ?", [status, row.id]);
  await logActivity(req, "Update", "Roles & Permissions", `Changed role ${row.name} status to ${status}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/roles/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  if (row.is_protected) throw new HttpError(400, "System roles cannot be deleted.");
  await db.query("DELETE FROM roles WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Roles & Permissions", `Deleted role ${row.name}`);
  res.json({ success: true });
});

module.exports = router;
