
const fs = require("fs/promises");
const path = require("path");
const {
  DEFAULTS,
  readRaw,
  writeRaw,
  getSettings,
  cleanSettings,
} = require("../../lib/settings");

const UPLOADS = path.join(__dirname, "..", "..", "uploads");

async function readLogo() {
  return (await readRaw("logo")).file || "";
}

async function getGeneralSettings() {
  return getSettings("general");
}

async function saveGeneralSettings(body) {
  const settings = cleanSettings("general", body);
  await writeRaw("general", settings);
  return settings;
}

async function saveLogo(buffer, extension) {
  const file = `logo-${Date.now()}.${extension}`;

  await fs.mkdir(UPLOADS, { recursive: true });
  await fs.writeFile(path.join(UPLOADS, file), buffer);

  // Replace the previous logo only after the new file is written.
  try {
    await deleteLogo();
    await writeRaw("logo", { file });
  } catch (error) {
    await fs.rm(path.join(UPLOADS, file), { force: true });
    throw error;
  }

  return file;
}

async function deleteLogo() {
  const file = await readLogo();

  if (file) {
    await fs.rm(
      path.join(UPLOADS, path.basename(file)),
      { force: true }
    );
  }

  await writeRaw("logo", {});
}

async function resetGeneralSettings() {
  await deleteLogo();
  await writeRaw("general", DEFAULTS.general);
}

module.exports = {
  query: async (...args) => {
    const db = require("../../lib/db");
    return db.query(...args);
  },
  transaction: async (work) => {
    const db = require("../../lib/db");
    return db.transaction(work);
  },
  readLogo,
  getGeneralSettings,
  saveGeneralSettings,
  saveLogo,
  deleteLogo,
  resetGeneralSettings,
};
