
const db = require("../../lib/db");
const { HttpError, parseId } = require("../../lib/utils");

async function getAllFeatures() {
  return db.query("SELECT * FROM features ORDER BY id DESC");
}

async function findFeature(id) {
  const [row] = await db.query(
    "SELECT * FROM features WHERE id = ?",
    [parseId(id)]
  );

  if (!row) {
    throw new HttpError(404, "Feature not found.");
  }

  return row;
}

async function checkFeatureCode(code, currentId = 0) {
  const [row] = await db.query(
    "SELECT id FROM features WHERE code = ? AND id <> ?",
    [code, currentId]
  );

  if (row) {
    throw new HttpError(409, "This feature code already exists.");
  }
}

async function createFeature(data, createdAt) {
  const result = await db.query(
    `INSERT INTO features
      (code, name, product, category, description, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      data.code,
      data.name,
      data.product,
      data.category,
      data.description,
      data.status,
      createdAt,
    ]
  );

  return result.insertId;
}

async function updateFeature(id, data) {
  await db.query(
    `UPDATE features
     SET code = ?, name = ?, product = ?, category = ?,
         description = ?, status = ?
     WHERE id = ?`,
    [
      data.code,
      data.name,
      data.product,
      data.category,
      data.description,
      data.status,
      id,
    ]
  );
}

async function updateFeatureStatus(id, status) {
  await db.query(
    "UPDATE features SET status = ? WHERE id = ?",
    [status, id]
  );
}

async function deleteFeature(id) {
  await db.query(
    "DELETE FROM features WHERE id = ?",
    [id]
  );
}

async function getPlanDefaults() {
  return db.query(
    `SELECT plan_features.*, features.product
     FROM plan_features
     JOIN features ON features.id = plan_features.feature_id
     ORDER BY plan_features.id`
  );
}

async function getClientAccess() {
  return db.query(
    "SELECT * FROM client_access ORDER BY id DESC"
  );
}

async function getClientOverrides() {
  return db.query(
    "SELECT * FROM client_feature_overrides"
  );
}

async function findClientAccess(id) {
  const [row] = await db.query(
    "SELECT * FROM client_access WHERE id = ?",
    [parseId(id)]
  );

  if (!row) {
    throw new HttpError(404, "Client access record not found.");
  }

  return row;
}

async function findDuplicateClientAccess(client, product) {
  const [row] = await db.query(
    "SELECT id FROM client_access WHERE client = ? AND product = ?",
    [client, product]
  );

  return Boolean(row);
}

async function createClientAccess(client, product, plan, createdAt) {
  const result = await db.query(
    `INSERT INTO client_access
      (client, product, plan_name, created_at)
     VALUES (?, ?, ?, ?)`,
    [client, product, plan, createdAt]
  );

  return result.insertId;
}

async function upsertPlanDefault(plan, featureId, enabled) {
  await db.query(
    `INSERT INTO plan_features
      (plan_name, feature_id, enabled)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE enabled = VALUES(enabled)`,
    [plan, featureId, enabled]
  );
}

async function upsertClientOverride(accessId, featureId, enabled) {
  await db.query(
    `INSERT INTO client_feature_overrides
      (client_access_id, feature_id, enabled)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE enabled = VALUES(enabled)`,
    [accessId, featureId, enabled]
  );
}

async function deleteClientOverride(accessId, featureId) {
  await db.query(
    `DELETE FROM client_feature_overrides
     WHERE client_access_id = ? AND feature_id = ?`,
    [accessId, parseId(featureId)]
  );
}

async function deleteClientAccess(id) {
  await db.query(
    "DELETE FROM client_access WHERE id = ?",
    [id]
  );
}

module.exports = {
  // Shared database helpers retained for project conventions.
  query(sql, params = []) {
    return db.query(sql, params);
  },

  transaction(work) {
    return db.transaction(work);
  },

  getAllFeatures,
  findFeature,
  checkFeatureCode,
  createFeature,
  updateFeature,
  updateFeatureStatus,
  deleteFeature,
  getPlanDefaults,
  getClientAccess,
  getClientOverrides,
  findClientAccess,
  findDuplicateClientAccess,
  createClientAccess,
  upsertPlanDefault,
  upsertClientOverride,
  deleteClientOverride,
  deleteClientAccess,
};
