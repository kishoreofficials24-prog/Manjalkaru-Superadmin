
const generalSettingsModel = require("./generalSettingsModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { HttpError } = require("../../lib/utils");

// Allowed image signatures.
// SVG is intentionally excluded because it can contain scripts.
const IMAGE_TYPES = [
  {
    ext: "png",
    test: (buffer) =>
      buffer.subarray(0, 4).toString("hex") === "89504e47",
  },
  {
    ext: "jpg",
    test: (buffer) =>
      buffer.subarray(0, 3).toString("hex") === "ffd8ff",
  },
  {
    ext: "webp",
    test: (buffer) =>
      buffer.subarray(0, 4).toString() === "RIFF" &&
      buffer.subarray(8, 12).toString() === "WEBP",
  },
];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

async function respond(res) {
  const file = await generalSettingsModel.readLogo();
  const settings =
    await generalSettingsModel.getGeneralSettings();

  res.json({
    success: true,
    data: {
      settings,
      logoUrl: file ? `/uploads/${file}` : "",
    },
  });
}

// GET /api/settings/general
async function getGeneral(req, res) {
  await respond(res);
}

// PUT /api/settings/general
async function updateGeneral(req, res) {
  const settings = await generalSettingsModel
    .getGeneralSettings()
    .then(() => {
      const { cleanSettings } = require("../../lib/settings");
      return cleanSettings("general", req.body);
    });

  if (!settings.companyName) {
    throw new HttpError(400, "Company name is required.");
  }

  if (!settings.platformName) {
    throw new HttpError(400, "Platform name is required.");
  }

  v.email(settings, "email", "Company email");
  v.email(settings, "supportEmail", "Support email");

  await generalSettingsModel.saveGeneralSettings(settings);

  await logActivity(
    req,
    "Update",
    "System Settings",
    "Updated general settings"
  );

  await respond(res);
}

// POST /api/settings/general/logo
async function uploadLogo(req, res) {
  const match =
    /^data:image\/[a-z.+-]+;base64,([A-Za-z0-9+/=]+)$/.exec(
      req.body?.image || ""
    );

  const buffer = match ? Buffer.from(match[1], "base64") : null;

  if (!buffer || buffer.length === 0) {
    throw new HttpError(
      400,
      "Please select a valid image file."
    );
  }

  if (buffer.length > 5 * 1024 * 1024) {
    throw new HttpError(
      400,
      "Logo image must be smaller than 5 MB."
    );
  }

  const type = IMAGE_TYPES.find((item) =>
    item.test(buffer)
  );

  if (!type) {
    throw new HttpError(
      400,
      "Logo must be a PNG, JPG or WEBP image."
    );
  }

  await generalSettingsModel.saveLogo(buffer, type.ext);

  await logActivity(
    req,
    "Update",
    "System Settings",
    "Changed company logo"
  );

  await respond(res);
}

// DELETE /api/settings/general/logo
async function removeLogo(req, res) {
  await generalSettingsModel.deleteLogo();

  await logActivity(
    req,
    "Update",
    "System Settings",
    "Removed company logo"
  );

  await respond(res);
}

// POST /api/settings/general/reset
async function resetGeneral(req, res) {
  await generalSettingsModel.resetGeneralSettings();

  await logActivity(
    req,
    "Update",
    "System Settings",
    "Reset general settings"
  );

  await respond(res);
}

module.exports = {
  asyncHandler,
  getGeneral,
  updateGeneral,
  uploadLogo,
  removeLogo,
  resetGeneral,
};
