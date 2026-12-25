const db = require("../../lib/db");

// Build filters for activity log queries
function buildWhereClause(filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.search) {
    conditions.push(`
      (
        CAST(id AS CHAR) LIKE ?
        OR action LIKE ?
        OR details LIKE ?
      )
    `);

    const search = `%${filters.search}%`;
    params.push(search, search, search);
  }

  if (filters.action) {
    conditions.push("action = ?");
    params.push(filters.action);
  }

  if (
    filters.userId !== undefined &&
    filters.userId !== null &&
    filters.userId !== ""
  ) {
    const userId = Number(filters.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new Error("Invalid user ID filter");
    }

    conditions.push("user_id = ?");
    params.push(userId);
  }

  if (filters.startDate) {
    conditions.push("created_at >= ?");
    params.push(filters.startDate);
  }

  if (filters.endDate) {
    conditions.push(
      "created_at < DATE_ADD(?, INTERVAL 1 DAY)"
    );
    params.push(filters.endDate);
  }

  return {
    whereClause: conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "",
    params,
  };
}

// Get activity logs with search, filters and pagination
async function getActivityLogs(filters = {}) {
  const { whereClause, params } = buildWhereClause(filters);

  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(filters.limit, 10) || 20)
  );

  const offset = Math.max(
    0,
    Number.parseInt(filters.offset, 10) || 0
  );

  const sql = `
    SELECT *
    FROM activity_logs
    ${whereClause}
    ORDER BY created_at DESC, id DESC
    LIMIT ? OFFSET ?
  `;

  const [rows] = await db.query(sql, [
    ...params,
    limit,
    offset,
  ]);

  return rows;
}

// Count logs matching the same filters
async function countActivityLogs(filters = {}) {
  const { whereClause, params } = buildWhereClause(filters);

  const sql = `
    SELECT COUNT(*) AS total
    FROM activity_logs
    ${whereClause}
  `;

  const [rows] = await db.query(sql, params);

  return Number(rows[0]?.total || 0);
}

// Get a single activity log
async function getActivityLogById(id) {
  const logId = Number(id);

  if (!Number.isInteger(logId) || logId <= 0) {
    return null;
  }

  const sql = `
    SELECT *
    FROM activity_logs
    WHERE id = ?
    LIMIT 1
  `;

  const [rows] = await db.query(sql, [logId]);

  return rows[0] || null;
}

module.exports = {
  // Shared database helpers
  query(sql, params = []) {
    return db.query(sql, params);
  },

  transaction(work) {
    return db.transaction(work);
  },

  // Activity logs methods
  getActivityLogs,
  countActivityLogs,
  getActivityLogById,
};