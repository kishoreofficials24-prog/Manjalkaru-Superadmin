
const db = require("../../lib/db");
const { HttpError, parseId, formatDate } = require("../../lib/utils");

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

async function findRow(id) {
  const [row] = await db.query(
    "SELECT * FROM notifications WHERE id = ?",
    [parseId(id)]
  );

  if (!row) {
    throw new HttpError(404, "Notification not found.");
  }

  return row;
}

async function getAll() {
  const rows = await db.query(
    "SELECT * FROM notifications ORDER BY id DESC"
  );

  return rows.map(toJson);
}

async function getById(id) {
  return toJson(await findRow(id));
}

async function create(data, createdAt) {
  const result = await db.query(
    `INSERT INTO notifications (
      title, message, category, audience, company, priority, status,
      created_date, publish_date, expiry_date, created_by, created_at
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
      createdAt,
    ]
  );

  return toJson(await findRow(result.insertId));
}

async function update(id, data) {
  const row = await findRow(id);

  await db.query(
    `UPDATE notifications SET
      title = ?, message = ?, category = ?, audience = ?, company = ?,
      priority = ?, status = ?, created_date = ?, publish_date = ?,
      expiry_date = ?, created_by = ?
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

  return toJson(await findRow(row.id));
}

async function publish(id, currentDate) {
  const row = await findRow(id);

  if (row.expiry_date && row.expiry_date < currentDate) {
    throw new HttpError(
      400,
      "This notification has already expired. Change the expiry date first."
    );
  }

  await db.query(
    "UPDATE notifications SET status = 'Published', publish_date = ? WHERE id = ?",
    [currentDate, row.id]
  );

  return toJson(await findRow(row.id));
}

async function remove(id) {
  const row = await findRow(id);
  await db.query("DELETE FROM notifications WHERE id = ?", [row.id]);
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  publish,
  remove,
};
