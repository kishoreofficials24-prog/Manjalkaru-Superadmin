
const net = require("net");
const securitySettingsModel = require("./securitySettingsModel");
const v = require("../../lib/validate");
const { logActivity, clientIp } = require("../../lib/activity");
const { HttpError, parseId } = require("../../lib/utils");
const { cleanSettings, checkRange } = require("../../lib/settings");

const MODULE = "System Settings";

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

async function respond(req, res) {
  res.json({
    success: true,
    data: {
      settings: await securitySettingsModel.getSecuritySettings(),
      ips: await securitySettingsModel.getAllowedIps(),
      currentIp: clientIp(req),
    },
  });
}

// Prevent an administrator from locking themselves out.
function checkOwnIp(req, ips) {
  const ip = clientIp(req);

  if (
    !ips.some(
      (item) =>
        item.address === ip &&
        item.status === "Active"
    )
  ) {
    throw new HttpError(
      400,
      `Your current IP address (${ip}) must stay in the allowlist while IP restriction is on.`
    );
  }
}

// GET /api/settings/security
const getSecurity = asyncHandler(async (req, res) => {
  await respond(req, res);
});

// PUT /api/settings/security
const updateSecurity = asyncHandler(async (req, res) => {
  const settings = cleanSettings("security", req.body);

  checkRange(
    settings,
    "minPasswordLength",
    8,
    32,
    "Password length must be between 8 and 32 characters."
  );

  checkRange(
    settings,
    "maxLoginAttempts",
    1,
    20,
    "Login attempts must be between 1 and 20."
  );

  checkRange(
    settings,
    "lockoutDuration",
    1,
    1440,
    "Lockout duration must be between 1 and 1440 minutes."
  );

  checkRange(
    settings,
    "sessionTimeout",
    5,
    1440,
    "Session timeout must be between 5 and 1440 minutes."
  );

  checkRange(
    settings,
    "maxConcurrentSessions",
    1,
    100,
    "Concurrent sessions must be between 1 and 100."
  );

  if (settings.restrictByIP) {
    const ips = await securitySettingsModel.getAllowedIps();
    checkOwnIp(req, ips);
  }

  await securitySettingsModel.saveSecuritySettings(settings);

  await logActivity(
    req,
    "Update",
    MODULE,
    "Updated security settings"
  );

  await respond(req, res);
});

// POST /api/settings/security/ips
const addAllowedIp = asyncHandler(async (req, res) => {
  const address = v.text(
    req.body,
    "address",
    "IP address",
    { required: true, max: 45 }
  );

  const label =
    v.text(req.body, "label", "Label", { max: 150 }) ||
    "Custom IP";

  if (net.isIP(address) !== 4) {
    throw new HttpError(
      400,
      "Enter a valid IPv4 address."
    );
  }

  const existing =
    await securitySettingsModel.findIpByAddress(address);

  if (existing) {
    throw new HttpError(
      409,
      "This IP address is already in the allowlist."
    );
  }

  await securitySettingsModel.addIp(address, label);

  await logActivity(
    req,
    "Create",
    MODULE,
    `Added ${address} to the IP allowlist`
  );

  await respond(req, res);
});

// DELETE /api/settings/security/ips/:id
const removeAllowedIp = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);

  const row = await securitySettingsModel.findIpById(id);

  if (!row) {
    throw new HttpError(404, "IP address not found.");
  }

  const settings =
    await securitySettingsModel.getSecuritySettings();

  if (settings.restrictByIP) {
    const ips = (
      await securitySettingsModel.getAllowedIps()
    ).filter((item) => Number(item.id) !== Number(id));

    checkOwnIp(req, ips);
  }

  await securitySettingsModel.removeIp(id);

  await logActivity(
    req,
    "Delete",
    MODULE,
    `Removed ${row.address} from the IP allowlist`
  );

  await respond(req, res);
});

// POST /api/settings/security/reset
const resetSecurity = asyncHandler(async (req, res) => {
  await securitySettingsModel.resetSecuritySettings();

  await logActivity(
    req,
    "Update",
    MODULE,
    "Reset security settings"
  );

  await respond(req, res);
});

module.exports = {
  asyncHandler,
  getSecurity,
  updateSecurity,
  addAllowedIp,
  removeAllowedIp,
  resetSecurity,
};
