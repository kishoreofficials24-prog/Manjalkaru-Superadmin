
const db = require("../../lib/db");
const { parseId } = require("../../lib/utils");

function normalizeProject(row) {
  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description || "",
    status: row.status || "Active",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function findById(id) {
  const rows = await db.query(
    `SELECT id, name, code, description, status, created_at, updated_at
     FROM sa_projects
     WHERE id = ?
     LIMIT 1`,
    [parseId(id)]
  );

  return normalizeProject(rows[0] || null);
}

async function getAll() {
  const rows = await db.query(
    `SELECT id, name, code, description, status, created_at, updated_at
     FROM sa_projects
     ORDER BY id DESC`
  );

  return rows.map(normalizeProject);
}

async function findByProjectId(projectCode, currentId = 0) {
  const rows = await db.query(
    `SELECT id
     FROM sa_projects
     WHERE LOWER(code) = LOWER(?)
       AND id <> ?
     LIMIT 1`,
    [projectCode, parseId(currentId)]
  );

  return rows[0] || null;
}

async function create(data) {
  const result = await db.query(
    `INSERT INTO sa_projects (name, code, description, status)
     VALUES (?, ?, ?, ?)`,
    [
      data.name,
      data.projectId,
      data.description || null,
      data.status,
    ]
  );

  return findById(result.insertId);
}

async function update(id, data) {
  const projectId = parseId(id);

  await db.query(
    `UPDATE sa_projects
     SET name = ?, code = ?, description = ?, status = ?
     WHERE id = ?`,
    [
      data.name,
      data.projectId,
      data.description || null,
      data.status,
      projectId,
    ]
  );

  return findById(projectId);
}

async function remove(id) {
  return db.query(
    "DELETE FROM sa_projects WHERE id = ?",
    [parseId(id)]
  );
}

module.exports = {
  findById,
  getAll,
  findByProjectId,
  create,
  update,
  remove,
};
