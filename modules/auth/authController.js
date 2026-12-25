
const authModel = require("./authModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { HttpError } = require("../../lib/utils");
const { getSettings } = require("../../lib/settings");
const {
  sha256,
  randomToken,
  hashPassword,
  checkPassword,
} = require("../../lib/security");
const { requireLogin, checkIp } = require("../../middleware/auth");

const toJson = (user) => ({
  username: user.username,
  name: user.name,
  role: user.role,
});

// Used to reduce timing differences when the username does not exist.
const dummyHash = hashPassword(randomToken());

async function login(req, res) {
  const username = v.text(req.body, "username", "Username", {
    required: true,
    max: 60,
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

  const user = await authModel.findUserByUsername(username);
  const now = Date.now();

  if (user && Number(user.locked_until) > now) {
    const minutes = Math.ceil(
      (Number(user.locked_until) - now) / 60000
    );

    throw new HttpError(
      429,
      `Too many failed attempts. Try again in ${minutes} minute(s).`
    );
  }

  const valid = await checkPassword(
    password,
    user ? user.password_hash : await dummyHash
  );

  if (!user || !valid) {
    if (user) {
      await authModel.incrementFailedAttempts(user.id);

      await authModel.lockUser(
        user.id,
        now + Number(security.lockoutDuration) * 60000,
        Number(security.maxLoginAttempts)
      );
    }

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
  const createdMs = Date.now();

  await authModel.resetFailedAttempts(user.id);
  await authModel.deleteExpiredSessions(createdMs);

  await authModel.createSession(
    sha256(token),
    user.id,
    createdMs + Number(security.sessionTimeout) * 60000,
    createdMs
  );

  const sessions = await authModel.getUserSessions(user.id);
  const maxSessions = Math.max(
    1,
    Number(security.maxConcurrentSessions) || 1
  );

  await authModel.deleteUserSessions(
    sessions.slice(maxSessions).map((session) => session.token_hash)
  );

  req.user = user;

  await logActivity(
    req,
    "Login",
    "Authentication",
    `${user.name} logged into the platform`
  );

  res.json({
    success: true,
    data: {
      token,
      user: toJson(user),
    },
  });
}

function me(req, res) {
  res.json({
    success: true,
    data: toJson(req.user),
  });
}

async function logout(req, res) {
  await authModel.deleteSession(req.tokenHash);

  await logActivity(
    req,
    "Logout",
    "Authentication",
    `${req.user.name} logged out of the platform`
  );

  res.json({ success: true });
}

module.exports = {
  login,
  me,
  logout,
  requireLogin,
};
