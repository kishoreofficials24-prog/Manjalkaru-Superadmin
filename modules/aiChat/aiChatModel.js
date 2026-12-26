const db = require("../../lib/db");
const { today } = require("../../lib/utils");

function getNextMonthFirstDay(day) {
  const [yearStr, monthStr] = day.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (month === 12) return `${year + 1}-01-01`;
  return `${year}-${String(month + 1).padStart(2, "0")}-01`;
}

async function checkLimits(settings) {
  const day = today();
  const firstDayOfMonth = `${day.slice(0, 7)}-01`;
  const nextMonthFirstDay = getNextMonthFirstDay(day);

  const dailyLimit = Number(settings?.dailyLimit);
  const monthlyLimit = Number(settings?.monthlyLimit);

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [[todayRow]] = await conn.query(
      "SELECT requests FROM ai_usage WHERE usage_date = ? FOR UPDATE",
      [day]
    );
    const [[monthRow]] = await conn.query(
      "SELECT COALESCE(SUM(requests), 0) AS total FROM ai_usage WHERE usage_date >= ? AND usage_date < ?",
      [firstDayOfMonth, nextMonthFirstDay]
    );

    const todayRequests = Number(todayRow?.requests) || 0;
    const monthRequests = Number(monthRow?.total) || 0;

    if (Number.isFinite(dailyLimit) && dailyLimit > 0 && todayRequests >= dailyLimit) {
      const error = new Error("Today's AI request limit is over.");
      error.status = 429;
      throw error;
    }
    if (Number.isFinite(monthlyLimit) && monthlyLimit > 0 && monthRequests >= monthlyLimit) {
      const error = new Error("This month's AI request limit is over.");
      error.status = 429;
      throw error;
    }

    await conn.query(
      `INSERT INTO ai_usage (usage_date, requests, tokens)
       VALUES (?, 1, 0)
       ON DUPLICATE KEY UPDATE requests = requests + 1`,
      [day]
    );

    await conn.commit();
    return day;
  } catch (error) {
    try { await conn.rollback(); } catch (_) {}
    throw error;
  } finally {
    conn.release();
  }
}

async function addTokenUsage(day, tokens) {
  const safeTokens = Math.max(0, Math.floor(Number(tokens) || 0));
  if (!safeTokens) return;

  return db.query(
    `INSERT INTO ai_usage (usage_date, requests, tokens)
     VALUES (?, 0, ?)
     ON DUPLICATE KEY UPDATE tokens = tokens + VALUES(tokens)`,
    [day, safeTokens]
  );
}

module.exports = { checkLimits, addTokenUsage };