
/**
 * Data-access layer for the aiChat module.
 * Uses the project's shared MySQL pool and conventions.
 */

const db = require("../../lib/db");
const { today } = require("../../lib/utils");

/**
 * Check daily/monthly AI usage limits and record the request.
 */
async function checkLimits(settings) {
  const day = today();
  const firstDayOfMonth = `${day.slice(0, 7)}-01`;

  const [todayRow] = await db.query(
    "SELECT requests FROM ai_usage WHERE usage_date = ?",
    [day]
  );

  const [monthRow] = await db.query(
    `SELECT SUM(requests) AS total
     FROM ai_usage
     WHERE usage_date >= ?`,
    [firstDayOfMonth]
  );

  if ((Number(todayRow?.requests) || 0) >= Number(settings.dailyLimit)) {
    const error = new Error("Today's AI request limit is over.");
    error.status = 429;
    throw error;
  }

  if ((Number(monthRow?.total) || 0) >= Number(settings.monthlyLimit)) {
    const error = new Error("This month's AI request limit is over.");
    error.status = 429;
    throw error;
  }

  await db.query(
    `INSERT INTO ai_usage (usage_date, requests, tokens)
     VALUES (?, 1, 0)
     ON DUPLICATE KEY UPDATE requests = requests + 1`,
    [day]
  );

  return day;
}

/**
 * Add consumed tokens to the usage record for the given day.
 */
async function addTokenUsage(day, tokens) {
  return db.query(
    "UPDATE ai_usage SET tokens = tokens + ? WHERE usage_date = ?",
    [Number(tokens) || 0, day]
  );
}

module.exports = {
  checkLimits,
  addTokenUsage,
};
