
const db = require("../../lib/db");
const { HttpError, parseId } = require("../../lib/utils");

async function findRow(id) {
  const ticketId = parseId(id);

  const [row] = await db.query(
    "SELECT * FROM sa_support_tickets WHERE id = ?",
    [ticketId]
  );

  if (!row) {
    throw new HttpError(404, "Support ticket not found.");
  }

  return row;
}

async function getComments(ticketId) {
  return db.query(
    `SELECT id, ticket_id, author, message, comment_date
     FROM sa_support_ticket_comments
     WHERE ticket_id = ?
     ORDER BY id ASC`,
    [ticketId]
  );
}

async function getAll() {
  const rows = await db.query(
    "SELECT * FROM sa_support_tickets ORDER BY id DESC"
  );

  const comments = await db.query(
    `SELECT id, ticket_id, author, message, comment_date
     FROM sa_support_ticket_comments
     ORDER BY id ASC`
  );

  return { rows, comments };
}

async function getById(id) {
  return findRow(id);
}

async function create(data) {
  return db.query(
    `INSERT INTO sa_support_tickets (
      subject, client, product, category, priority, status,
      reported_by, assigned_to, created_date, due_date,
      description, resolution
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.subject,
      data.client,
      data.product,
      data.category,
      data.priority,
      data.status,
      data.reportedBy,
      data.assignedTo,
      data.createdDate,
      data.dueDate || null,
      data.description,
      data.resolution || null,
    ]
  );
}

async function update(id, data) {
  const row = await findRow(id);

  await db.query(
    `UPDATE sa_support_tickets SET
      subject = ?,
      client = ?,
      product = ?,
      category = ?,
      priority = ?,
      status = ?,
      reported_by = ?,
      assigned_to = ?,
      created_date = ?,
      due_date = ?,
      description = ?,
      resolution = ?
     WHERE id = ?`,
    [
      data.subject,
      data.client,
      data.product,
      data.category,
      data.priority,
      data.status,
      data.reportedBy,
      data.assignedTo,
      data.createdDate,
      data.dueDate || null,
      data.description,
      data.resolution || null,
      row.id,
    ]
  );

  return row.id;
}

async function updateStatus(id, status, resolution) {
  const row = await findRow(id);

  await db.query(
    `UPDATE sa_support_tickets
     SET status = ?, resolution = ?
     WHERE id = ?`,
    [status, resolution || null, row.id]
  );

  return row;
}

async function addComment(id, author, message) {
  const row = await findRow(id);

  await db.query(
    `INSERT INTO sa_support_ticket_comments
      (ticket_id, author, message, comment_date)
     VALUES (?, ?, ?, ?)`,
    [row.id, author, message, new Date().toISOString().slice(0, 10)]
  );

  return row;
}

async function remove(id) {
  const row = await findRow(id);

  await db.query(
    "DELETE FROM sa_support_tickets WHERE id = ?",
    [row.id]
  );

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
