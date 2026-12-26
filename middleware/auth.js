
const db = require("../lib/db");
const { sha256 } = require("../lib/security");
const { HttpError } = require("../lib/utils");
const { getSettings } = require("../lib/settings");
const { clientIp } = require("../lib/activity");

async function checkIp(req, security) {
  if (!security.restrictByIP) return;

  const rows = await db.query(
    `SELECT id
     FROM allowed_ips
     WHERE address = ?
       AND status = 'Active'`,
    [clientIp(req)]
  );

  if (!rows.length) {
    throw new HttpError(
      403,
      "Access from this IP address is not allowed."
    );
  }
}

async function requireLogin(req, res, next) {
  try {
    const token = /^Bearer ([a-f0-9]{64})$/.exec(
      req.get("authorization") || ""
    )?.[1];

    if (!token) {
      throw new HttpError(401, "Please sign in.");
    }

    const tokenHash = sha256(token);

    const [user] = await db.query(
      `SELECT
         users.id,
         users.tenant_id,
         users.username,
         users.full_name AS name,
         users.role,
         users.status
       FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = ?
         AND sessions.expires_at > ?
         AND users.status = 'active'
       LIMIT 1`,
      [tokenHash, Date.now()]
    );

    if (!user) {
      throw new HttpError(
        401,
        "Your session has expired or your account is inactive. Please sign in again."
      );
    }

    const security = await getSettings("security");

    await checkIp(req, security);

    await db.query(
      "UPDATE sessions SET expires_at = ? WHERE token_hash = ?",
      [
        Date.now() + Number(security.sessionTimeout) * 60000,
        tokenHash,
      ]
    );

    req.user = user;
    req.tokenHash = tokenHash;

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  requireLogin,
  checkIp,
};
