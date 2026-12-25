
const db = require("../../lib/db");

async function findUserByUsername(username) {
  const [user] = await db.query(
    "SELECT * FROM users WHERE username = ?",
    [username]
  );

  return user;
}

async function incrementFailedAttempts(userId) {
  return db.query(
    "UPDATE users SET failed_attempts = failed_attempts + 1 WHERE id = ?",
    [userId]
  );
}

async function lockUser(userId, lockedUntil, maxAttempts) {
  return db.query(
    `UPDATE users
     SET locked_until = ?, failed_attempts = 0
     WHERE id = ? AND failed_attempts >= ?`,
    [lockedUntil, userId, maxAttempts]
  );
}

async function resetFailedAttempts(userId) {
  return db.query(
    "UPDATE users SET failed_attempts = 0, locked_until = 0 WHERE id = ?",
    [userId]
  );
}

async function deleteExpiredSessions(now) {
  return db.query(
    "DELETE FROM sessions WHERE expires_at <= ?",
    [now]
  );
}

async function createSession(tokenHash, userId, expiresAt, createdMs) {
  return db.query(
    `INSERT INTO sessions
     (token_hash, user_id, expires_at, created_ms)
     VALUES (?, ?, ?, ?)`,
    [tokenHash, userId, expiresAt, createdMs]
  );
}

async function getUserSessions(userId) {
  return db.query(
    `SELECT token_hash
     FROM sessions
     WHERE user_id = ?
     ORDER BY created_ms DESC`,
    [userId]
  );
}

async function deleteSession(tokenHash) {
  return db.query(
    "DELETE FROM sessions WHERE token_hash = ?",
    [tokenHash]
  );
}

async function deleteUserSessions(tokenHashes) {
  for (const tokenHash of tokenHashes) {
    await deleteSession(tokenHash);
  }
}

module.exports = {
  query: (sql, params = []) => db.query(sql, params),
  transaction: (work) => db.transaction(work),
  findUserByUsername,
  incrementFailedAttempts,
  lockUser,
  resetFailedAttempts,
  deleteExpiredSessions,
  createSession,
  getUserSessions,
  deleteSession,
  deleteUserSessions,
};
