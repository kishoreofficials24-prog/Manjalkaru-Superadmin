
const db = require("../../lib/db");
const { parseId } = require("../../lib/utils");
const {
  DEFAULTS,
  writeRaw,
  getSettings,
} = require("../../lib/settings");

async function getAllowedIps() {
  return db.query(
    "SELECT id, address, label, status FROM allowed_ips ORDER BY id"
  );
}

async function findIpByAddress(address) {
  const [row] = await db.query(
    "SELECT id FROM allowed_ips WHERE address = ?",
    [address]
  );

  return row || null;
}

async function findIpById(id) {
  const parsedId = parseId(id);
  const ips = await getAllowedIps();

  return ips.find((item) => Number(item.id) === parsedId) || null;
}

async function addIp(address, label) {
  return db.query(
    `INSERT INTO allowed_ips (address, label, status)
     VALUES (?, ?, 'Active')`,
    [address, label]
  );
}

async function removeIp(id) {
  return db.query(
    "DELETE FROM allowed_ips WHERE id = ?",
    [parseId(id)]
  );
}

async function saveSecuritySettings(settings) {
  return writeRaw("security", settings);
}

async function getSecuritySettings() {
  return getSettings("security");
}

async function resetSecuritySettings() {
  await writeRaw("security", DEFAULTS.security);
  await db.query("DELETE FROM allowed_ips");
}

module.exports = {
  getAllowedIps,
  findIpByAddress,
  findIpById,
  addIp,
  removeIp,
  getSecuritySettings,
  saveSecuritySettings,
  resetSecuritySettings,
};
