
const db = require("../../lib/db");
const { HttpError, parseId } = require("../../lib/utils");

async function findById(id) {
  const licenseId = parseId(id);

  const [row] = await db.query(
    "SELECT * FROM licenses WHERE id = ?",
    [licenseId]
  );

  if (!row) {
    throw new HttpError(404, "License not found.");
  }

  return row;
}

async function findByLicenseKey(licenseKey, currentId = 0) {
  const [row] = await db.query(
    "SELECT id FROM licenses WHERE license_key = ? AND id <> ?",
    [licenseKey, currentId]
  );

  return row || null;
}

async function getAll() {
  return db.query("SELECT * FROM licenses ORDER BY id DESC");
}

async function create(data, createdAt) {
  const result = await db.query(
    `INSERT INTO licenses (
      license_key, client, product, plan_name, license_type,
      start_date, expiry_date, activation_limit,
      activated_devices, status, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.licenseKey,
      data.client,
      data.product,
      data.plan,
      data.licenseType,
      data.startDate,
      data.expiryDate,
      data.activationLimit,
      data.activatedDevices,
      data.status,
      data.notes,
      createdAt,
    ]
  );

  return findById(result.insertId);
}

async function update(id, data) {
  const row = await findById(id);

  await db.query(
    `UPDATE licenses SET
      license_key = ?, client = ?, product = ?, plan_name = ?,
      license_type = ?, start_date = ?, expiry_date = ?,
      activation_limit = ?, activated_devices = ?,
      status = ?, notes = ?
    WHERE id = ?`,
    [
      data.licenseKey,
      data.client,
      data.product,
      data.plan,
      data.licenseType,
      data.startDate,
      data.expiryDate,
      data.activationLimit,
      data.activatedDevices,
      data.status,
      data.notes,
      row.id,
    ]
  );

  return findById(row.id);
}

async function updateStatus(id, status) {
  const row = await findById(id);

  await db.query(
    "UPDATE licenses SET status = ? WHERE id = ?",
    [status, row.id]
  );

  return findById(row.id);
}

async function renew(id, expiryDate) {
  const row = await findById(id);

  await db.query(
    "UPDATE licenses SET expiry_date = ?, status = 'Active' WHERE id = ?",
    [expiryDate, row.id]
  );

  return findById(row.id);
}

async function updateDeviceCount(id, direction) {
  const row = await findById(id);

  let result;

  if (direction === "add") {
    result = await db.query(
      `UPDATE licenses
       SET activated_devices = activated_devices + 1
       WHERE id = ? AND activated_devices < activation_limit`,
      [row.id]
    );
  } else {
    result = await db.query(
      `UPDATE licenses
       SET activated_devices = activated_devices - 1
       WHERE id = ? AND activated_devices > 0`,
      [row.id]
    );
  }

  if (!result.affectedRows) {
    throw new HttpError(
      400,
      direction === "add"
        ? "Activation limit reached."
        : "No activated devices to remove."
    );
  }

  return findById(row.id);
}

async function remove(id) {
  const row = await findById(id);

  await db.query("DELETE FROM licenses WHERE id = ?", [row.id]);

  return row;
}

module.exports = {
  query(sql, params = []) {
    return db.query(sql, params);
  },
  transaction(work) {
    return db.transaction(work);
  },
  findById,
  findByLicenseKey,
  getAll,
  create,
  update,
  updateStatus,
  renew,
  updateDeviceCount,
  remove,
};
