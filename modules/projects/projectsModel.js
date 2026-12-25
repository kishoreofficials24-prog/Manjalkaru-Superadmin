
const db = require("../../lib/db");
const { parseId } = require("../../lib/utils");

async function findById(id) {
  const [row] = await db.query(
    "SELECT * FROM projects WHERE id = ?",
    [parseId(id)]
  );

  return row || null;
}

async function getAll() {
  return db.query(
    "SELECT * FROM projects ORDER BY id DESC"
  );
}

async function findByProjectId(projectId, currentId = 0) {
  const [row] = await db.query(
    "SELECT id FROM projects WHERE project_id = ? AND id <> ?",
    [projectId, currentId]
  );

  return row || null;
}

async function create(data, createdAt) {
  const result = await db.query(
    `INSERT INTO projects (
      name, project_id, category, organization, manager,
      start_date, due_date, status, progress, technologies,
      description, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.projectId,
      data.category,
      data.organization,
      data.manager,
      data.startDate || null,
      data.dueDate || null,
      data.status,
      data.progress,
      data.technologies,
      data.description,
      createdAt,
    ]
  );

  return findById(result.insertId);
}

async function update(id, data) {
  const projectId = parseId(id);

  await db.query(
    `UPDATE projects SET
      name = ?, project_id = ?, category = ?, organization = ?,
      manager = ?, start_date = ?, due_date = ?, status = ?,
      progress = ?, technologies = ?, description = ?
    WHERE id = ?`,
    [
      data.name,
      data.projectId,
      data.category,
      data.organization,
      data.manager,
      data.startDate || null,
      data.dueDate || null,
      data.status,
      data.progress,
      data.technologies,
      data.description,
      projectId,
    ]
  );

  return findById(projectId);
}

async function remove(id) {
  return db.query(
    "DELETE FROM projects WHERE id = ?",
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
