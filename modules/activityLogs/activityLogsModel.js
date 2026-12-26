const db = require("../../lib/db");

function buildWhereClause(filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.search) {
    conditions.push(`(
      CAST(id AS CHAR) LIKE ?
      OR user_name LIKE ?
      OR role LIKE ?
      OR action LIKE ?
      OR module LIKE ?
      OR description LIKE ?
      OR ip_address LIKE ?
    )`);

    const search = `%${filters.search}%`;
    params.push(
      search,
      search,
      search,
      search,
      search,
      search,
      search
    );
  }

  if (filters.action) {
    conditions.push("action = ?");
    params.push(filters.action);
  }

  if (filters.module) {
    conditions.push("module = ?");
    params.push(filters.module);
  }

  if (filters.role) {
    conditions.push("role = ?");
    params.push(filters.role);
  }

  if (filters.status) {
    conditions.push("status = ?");
    params.push(filters.status);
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

async function getActivityLogs(filters = {}) {
  const { whereClause, params } = buildWhereClause(filters);

  const limit = Math.min(
    100,
    Math.max(1, parseInt(filters.limit, 10) || 20)
  );

  const offset = Math.max(
    0,
    parseInt(filters.offset, 10) || 0
  );

  return db.query(
    `SELECT
       id,
       id AS activityId,
       user_name AS user,
       role,
       action,
       module,
       description,
       ip_address AS ipAddress,
       status,
       created_at AS createdAt,
       DATE_FORMAT(created_at, '%Y-%m-%d') AS date,
       DATE_FORMAT(created_at, '%H:%i:%s') AS time
     FROM activity_logs
     ${whereClause}
     ORDER BY created_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
}

async function countActivityLogs(filters = {}) {
  const { whereClause, params } = buildWhereClause(filters);

  const rows = await db.query(
    `SELECT COUNT(*) AS total
     FROM activity_logs
     ${whereClause}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function getActivityLogById(id) {
  const logId = Number(id);

  if (!Number.isSafeInteger(logId) || logId <= 0) {
    return null;
  }

  const rows = await db.query(
    `SELECT
       id,
       id AS activityId,
       user_name AS user,
       role,
       action,
       module,
       description,
       ip_address AS ipAddress,
       status,
       created_at AS createdAt,
       DATE_FORMAT(created_at, '%Y-%m-%d') AS date,
       DATE_FORMAT(created_at, '%H:%i:%s') AS time
     FROM activity_logs
     WHERE id = ?
     LIMIT 1`,
    [logId]
  );

  return rows[0] || null;
}

module.exports = {
  getActivityLogs,
  countActivityLogs,
  getActivityLogById,
};