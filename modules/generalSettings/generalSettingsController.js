
// server/modules/generalSettings/generalSettingsController.js

const generalSettingsModel = require("./generalSettingsModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { HttpError } = require("../../lib/utils");

// SVG is excluded to avoid active content in uploaded logos.
const IMAGE_TYPES = [
  {
    mime: "image/png",
    ext: "png",
    test: (buffer) =>
      buffer.length >= 8 &&
      buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a",
  },
  {
    mime: "image/jpeg",
    ext: "jpg",
    test: (buffer) =>
      buffer.length >= 3 &&
      buffer.subarray(0, 3).toString("hex") === "ffd8ff",
  },
  {
    mime: "image/webp",
    ext: "webp",
    test: (buffer) =>
      buffer.length >= 12 &&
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
  const [file, settings] = await Promise.all([
    generalSettingsModel.readLogo(),
    generalSettingsModel.getGeneralSettings(),
  ]);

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
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "Settings body must be an object.");
  }

  const settings = generalSettingsModel
    ? require("../../lib/settings").cleanSettings("general", body)
    : {};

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
  const image = req.body?.image;

  if (typeof image !== "string") {
    throw new HttpError(400, "Please select a valid image file.");
  }

  const match =
    /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(
      image
    );

  if (!match) {
    throw new HttpError(
      400,
      "Please provide a valid PNG, JPG or WEBP image."
    );
  }

  const mime = match[1];
  const base64 = match[2];

  if (
    base64.length % 4 !== 0 ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      base64
    )
  ) {
    throw new HttpError(400, "Invalid image encoding.");
  }

  const buffer = Buffer.from(base64, "base64");

  if (!buffer.length) {
    throw new HttpError(400, "Please select a valid image file.");
  }

  if (buffer.length > 5 * 1024 * 1024) {
    throw new HttpError(400, "Logo image must be smaller than 5 MB.");
  }

  const type = IMAGE_TYPES.find(
    (item) => item.mime === mime && item.test(buffer)
  );

  if (!type) {
    throw new HttpError(
      400,
      "Image content does not match a supported PNG, JPG or WEBP format."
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
