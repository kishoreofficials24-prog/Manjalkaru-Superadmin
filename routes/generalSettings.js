// GENERAL SETTINGS  ->  /api/settings/general
const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError } = require("../lib/utils");
const { DEFAULTS, readRaw, writeRaw, getSettings, cleanSettings } = require("../lib/settings");

const router = express.Router();
const UPLOADS = path.join(__dirname, "..", "uploads");

// First bytes of each allowed image type. SVG is not allowed because it can contain scripts.
const IMAGE_TYPES = [
  { ext: "png", test: (b) => b.subarray(0, 4).toString("hex") === "89504e47" },
  { ext: "jpg", test: (b) => b.subarray(0, 3).toString("hex") === "ffd8ff" },
  { ext: "webp", test: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
];

const readLogo = async () => (await readRaw("logo")).file || "";

async function deleteLogo() {
  const file = await readLogo();
  if (file) await fs.rm(path.join(UPLOADS, path.basename(file)), { force: true });
  await writeRaw("logo", {});
}

async function respond(res) {
  const file = await readLogo();
  res.json({
    success: true,
    data: { settings: await getSettings("general"), logoUrl: file ? `/uploads/${file}` : "" },
  });
}

// GET /api/settings/general
router.get("/", (req, res) => respond(res));

// PUT /api/settings/general
router.put("/", async (req, res) => {
  const settings = cleanSettings("general", req.body);
  if (!settings.companyName) throw new HttpError(400, "Company name is required.");
  if (!settings.platformName) throw new HttpError(400, "Platform name is required.");
  v.email(settings, "email", "Company email");
  v.email(settings, "supportEmail", "Support email");
  await writeRaw("general", settings);
  await logActivity(req, "Update", "System Settings", "Updated general settings");
  await respond(res);
});

// POST /api/settings/general/logo   body: { image: "data:image/png;base64,..." }
router.post("/logo", async (req, res) => {
  const match = /^data:image\/[a-z.+-]+;base64,([A-Za-z0-9+/=]+)$/.exec(req.body?.image || "");
  const buffer = match ? Buffer.from(match[1], "base64") : null;
  if (!buffer) throw new HttpError(400, "Please select a valid image file.");
  if (buffer.length > 5 * 1024 * 1024) throw new HttpError(400, "Logo image must be smaller than 5 MB.");
  const type = IMAGE_TYPES.find((item) => item.test(buffer));
  if (!type) throw new HttpError(400, "Logo must be a PNG, JPG or WEBP image.");

  const file = `logo-${Date.now()}.${type.ext}`;
  await fs.mkdir(UPLOADS, { recursive: true });
  await fs.writeFile(path.join(UPLOADS, file), buffer);
  await deleteLogo();
  await writeRaw("logo", { file });
  await logActivity(req, "Update", "System Settings", "Changed company logo");
  await respond(res);
});

// DELETE /api/settings/general/logo
router.delete("/logo", async (req, res) => {
  await deleteLogo();
  await logActivity(req, "Update", "System Settings", "Removed company logo");
  await respond(res);
});

// POST /api/settings/general/reset
router.post("/reset", async (req, res) => {
  await deleteLogo();
  await writeRaw("general", DEFAULTS.general);
  await logActivity(req, "Update", "System Settings", "Reset general settings");
  await respond(res);
});

module.exports = router;
