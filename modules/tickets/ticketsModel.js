
const db = require("../../lib/db");
const { HttpError, parseId, now, today } = require("../../lib/utils");

async function findRow(id) {
  const [row] = await db.query(
    "SELECT * FROM tickets WHERE id = ?",
    [parseId(id)]
  );

  if (!row) {
    throw new HttpError(404, "Ticket not found.");
  }

  return row;
}

async function getComments(ticketId) {
  return db.query(
    "SELECT * FROM ticket_comments WHERE ticket_id = ? ORDER BY id",
    [ticketId]
  );
}

async function getAll() {
  const rows = await db.query("SELECT * FROM tickets ORDER BY id DESC");
  const comments = await db.query(
    "SELECT * FROM ticket_comments ORDER BY id"
  );

  return { rows, comments };
}

async function getById(id) {
  return findRow(id);
}

async function create(data) {
  return db.query(
    `INSERT INTO tickets (
      subject, client, product, category, priority, status,
      assigned_to, created_date, due_date, description,
      resolution, created_at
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
}

async function update(id, data) {
  const row = await findRow(id);

  await db.query(
    `UPDATE tickets SET
      subject = ?, client = ?, product = ?, category = ?,
      priority = ?, status = ?, assigned_to = ?,
      created_date = ?, due_date = ?, description = ?,
      resolution = ?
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

  return row.id;
}

async function updateStatus(id, status, resolution) {
  const row = await findRow(id);

  await db.query(
    "UPDATE tickets SET status = ?, resolution = ? WHERE id = ?",
    [status, resolution, row.id]
  );

  return row;
}

async function addComment(id, author, message) {
  const row = await findRow(id);

  await db.query(
    `INSERT INTO ticket_comments
      (ticket_id, author, message, comment_date)
     VALUES (?, ?, ?, ?)`,
    [row.id, author, message, today()]
  );

  return row;
}

async function remove(id) {
  const row = await findRow(id);

  await db.query("DELETE FROM tickets WHERE id = ?", [row.id]);

  return row;
}

module.exports = {
  findRow,
  getComments,
  getAll,
  getById,
  create,
  update,
  updateStatus,
  addComment,
  remove,
};
