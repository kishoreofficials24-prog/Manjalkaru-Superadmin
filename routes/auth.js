
const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError } = require("../lib/utils");
const { getSettings } = require("../lib/settings");
const { sha256, randomToken } = require("../lib/security");
const { requireLogin, checkIp } = require("../middleware/auth");

const router = express.Router();

const toJson = (user) => ({
  id: user.id,
  username: user.username,
  name: user.full_name,
  role: user.role
});

router.post("/login", async (req, res) => {
  const username = v.text(req.body, "username", "Username", {
    required: true,
    max: 100
  });

  const password = req.body?.password;

  if (
    typeof password !== "string" ||
    !password ||
    password.length > 200
  ) {
    throw new HttpError(400, "Please enter username and password.");
  }

  const security = await getSettings("security");
  await checkIp(req, security);

  const [user] = await db.query(
    `SELECT id, username, full_name, password_hash, role, status
     FROM users
     WHERE username = ?`,
    [username]
  );

  if (
    !user ||
    user.role !== "super_admin" ||
    user.status !== "active"
  ) {
    await logActivity(
      req,
      "Login",
      "Authentication",
      `Login failed for username ${username}`,
      "Failed"
    );

    throw new HttpError(401, "Invalid username or password.");
  }

  const valid = await bcrypt.compare(password, user.password_hash);

  if (!valid) {
    await logActivity(
      req,
      "Login",
      "Authentication",
      `Login failed for username ${username}`,
      "Failed"
    );

    throw new HttpError(401, "Invalid username or password.");
  }

  const token = randomToken();
  const now = Date.now();

  await db.query(
    "DELETE FROM superadmin_sessions WHERE expires_at <= ?",
    [now]
  );

  await db.query(
    `INSERT INTO superadmin_sessions
     (token_hash, user_id, expires_at, created_ms)
     VALUES (?, ?, ?, ?)`,
    [
      sha256(token),
      user.id,
      now + Number(security.sessionTimeout) * 60000,
      now
    ]
  );

  req.user = user;

  await logActivity(
    req,
    "Login",
    "Authentication",
    `${user.full_name} logged into the platform`
  );

  res.json({
    success: true,
    data: {
      token,
      user: toJson(user)
    }
  });
});

// GET /api/auth/me
router.get("/me", requireLogin, (req, res) => {
  res.json({
    success: true,
    data: {
      id: req.user.id,
      username: req.user.username,
      name: req.user.name,
      role: req.user.role
    }
  });
});

// POST /api/auth/logout
router.post("/logout", requireLogin, async (req, res) => {
  await db.query(
    "DELETE FROM superadmin_sessions WHERE token_hash = ?",
    [req.tokenHash]
  );

  await logActivity(
    req,
    "Logout",
    "Authentication",
    `${req.user.name} logged out of the platform`
  );

  res.json({ success: true });
});

module.exports = router;
