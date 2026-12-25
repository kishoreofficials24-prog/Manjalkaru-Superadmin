
const db = require("../../lib/db");
const { HttpError, parseId } = require("../../lib/utils");

async function getAll() {
  const [saved, webhooks, apiKeys] = await Promise.all([
    db.query("SELECT name FROM integrations"),
    db.query("SELECT * FROM webhooks ORDER BY id"),
    db.query("SELECT * FROM api_keys ORDER BY id"),
  ]);

  return { saved, webhooks, apiKeys };
}

async function saveService(name, encryptedConfig, updatedAt) {
  await db.query(
    `INSERT INTO integrations
      (name, config_encrypted, updated_at)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE
       config_encrypted = VALUES(config_encrypted),
       updated_at = VALUES(updated_at)`,
    [name, encryptedConfig, updatedAt]
  );
}

async function deleteService(name) {
  await db.query(
    "DELETE FROM integrations WHERE name = ?",
    [name]
  );
}

async function createWebhook(name, event, url) {
  const result = await db.query(
    `INSERT INTO webhooks
      (name, event_name, url, status)
     VALUES (?, ?, ?, 'Active')`,
    [name, event, url]
  );

  return result.insertId;
}

async function findWebhook(id) {
  const [row] = await db.query(
    "SELECT * FROM webhooks WHERE id = ?",
    [parseId(id)]
  );

  if (!row) {
    throw new HttpError(404, "Webhook not found.");
  }

  return row;
}

async function updateWebhookStatus(id, status) {
  const row = await findWebhook(id);

  await db.query(
    "UPDATE webhooks SET status = ? WHERE id = ?",
    [status, row.id]
  );

  return findWebhook(row.id);
}

async function deleteWebhook(id) {
  const result = await db.query(
    "DELETE FROM webhooks WHERE id = ?",
    [parseId(id)]
  );

  if (!result.affectedRows) {
    throw new HttpError(404, "Webhook not found.");
  }
}

async function createApiKey(name, prefix, hash, createdDate) {
  const result = await db.query(
    `INSERT INTO api_keys
      (name, key_prefix, key_hash, status, created_date)
     VALUES (?, ?, ?, 'Active', ?)`,
    [name, prefix, hash, createdDate]
  );

  return result.insertId;
}

async function findApiKey(id) {
  const [row] = await db.query(
    "SELECT * FROM api_keys WHERE id = ?",
    [parseId(id)]
  );

  if (!row) {
    throw new HttpError(404, "API key not found.");
  }

  return row;
}

async function updateApiKeyStatus(id, status) {
  const row = await findApiKey(id);

  await db.query(
    "UPDATE api_keys SET status = ? WHERE id = ?",
    [status, row.id]
  );

  return findApiKey(row.id);
}

async function deleteApiKey(id) {
  const result = await db.query(
    "DELETE FROM api_keys WHERE id = ?",
    [parseId(id)]
  );

  if (!result.affectedRows) {
    throw new HttpError(404, "API key not found.");
  }
}

module.exports = {
  query(sql, params = []) {
    return db.query(sql, params);
  },

  transaction(work) {
    return db.transaction(work);
  },

  getAll,
  saveService,
  deleteService,
  createWebhook,
  findWebhook,
  updateWebhookStatus,
  deleteWebhook,
  createApiKey,
  findApiKey,
  updateApiKeyStatus,
  deleteApiKey,
};
