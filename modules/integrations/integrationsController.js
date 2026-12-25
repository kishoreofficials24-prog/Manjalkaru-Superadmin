
const integrationsModel = require("./integrationsModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  encrypt,
  sha256,
  randomToken,
} = require("../../lib/security");
const {
  HttpError,
  parseId,
  now,
  today,
} = require("../../lib/utils");

const MODULE = "System Settings";

const SERVICES = {
  "SMTP Email": [
    "host",
    "port",
    "username",
    "password",
    "fromEmail",
  ],
  "WhatsApp Business": [
    "phoneNumberId",
    "businessId",
    "accessToken",
  ],
  Razorpay: [
    "keyId",
    "keySecret",
    "webhookSecret",
  ],
  Stripe: [
    "publishableKey",
    "secretKey",
    "webhookSecret",
  ],
  "Google Drive": [
    "clientId",
    "clientSecret",
    "redirectUri",
  ],
  "AWS S3": [
    "accessKeyId",
    "secretAccessKey",
    "bucketName",
    "region",
  ],
  "Google Analytics": [
    "measurementId",
    "propertyId",
  ],
};

const WEBHOOK_STATUS_OPTIONS = ["Active", "Inactive"];
const API_KEY_STATUS_OPTIONS = ["Active", "Revoked"];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function webhookJson(row) {
  return {
    id: row.id,
    name: row.name,
    event: row.event_name,
    url: row.url,
    status: row.status,
  };
}

function apiKeyJson(row) {
  return {
    id: row.id,
    name: row.name,
    prefix: `${row.key_prefix}...`,
    created: row.created_date,
    status: row.status,
  };
}

function readService(name) {
  if (!Object.hasOwn(SERVICES, name)) {
    throw new HttpError(404, "Integration not found.");
  }

  return SERVICES[name];
}

// GET /api/integrations
async function getAll(req, res) {
  const { saved, webhooks, apiKeys } =
    await integrationsModel.getAll();

  res.json({
    success: true,
    data: {
      connected: saved.map((row) => row.name),
      webhooks: webhooks.map(webhookJson),
      apiKeys: apiKeys.map(apiKeyJson),
    },
  });
}

// PUT /api/integrations/services/:name
async function saveService(req, res) {
  const { name } = req.params;
  const fields = readService(name);
  const values = {};

  for (const key of fields) {
    values[key] = v.text(
      req.body,
      key,
      key,
      { required: true, max: 2000 }
    );
  }

  const encryptedConfig = encrypt(JSON.stringify(values));

  await integrationsModel.saveService(
    name,
    encryptedConfig,
    now()
  );

  await logActivity(
    req,
    "Update",
    MODULE,
    `Saved ${name} configuration`
  );

  res.json({ success: true });
}

// DELETE /api/integrations/services/:name
async function deleteService(req, res) {
  const { name } = req.params;

  readService(name);

  await integrationsModel.deleteService(name);

  await logActivity(
    req,
    "Delete",
    MODULE,
    `Removed ${name} configuration`
  );

  res.json({ success: true });
}

// POST /api/integrations/webhooks
async function createWebhook(req, res) {
  const name = v.text(
    req.body,
    "name",
    "Webhook name",
    { required: true, max: 150 }
  );

  const event = v.text(
    req.body,
    "event",
    "Event",
    { required: true, max: 80 }
  );

  const url = v.text(
    req.body,
    "url",
    "Webhook URL",
    { required: true, max: 500 }
  );

  if (!URL.canParse(url)) {
    throw new HttpError(
      400,
      "Enter a valid webhook URL."
    );
  }

  const parsedUrl = new URL(url);

  if (parsedUrl.protocol !== "https:") {
    throw new HttpError(
      400,
      "Webhook URL must use HTTPS."
    );
  }

  const id = await integrationsModel.createWebhook(
    name,
    event,
    url
  );

  await logActivity(
    req,
    "Create",
    MODULE,
    `Added webhook ${name}`
  );

  res.status(201).json({
    success: true,
    data: {
      id,
      name,
      event,
      url,
      status: "Active",
    },
  });
}

// PATCH /api/integrations/webhooks/:id/status
async function updateWebhookStatus(req, res) {
  const status = v.oneOf(
    req.body,
    "status",
    "Status",
    WEBHOOK_STATUS_OPTIONS
  );

  const id = parseId(req.params.id);

  const row = await integrationsModel.updateWebhookStatus(
    id,
    status
  );

  await logActivity(
    req,
    "Update",
    MODULE,
    `Changed webhook ${row.name} status to ${status}`
  );

  res.json({
    success: true,
    data: webhookJson(row),
  });
}

// DELETE /api/integrations/webhooks/:id
async function removeWebhook(req, res) {
  await integrationsModel.deleteWebhook(req.params.id);

  await logActivity(
    req,
    "Delete",
    MODULE,
    "Deleted a webhook"
  );

  res.json({ success: true });
}

// POST /api/integrations/api-keys
async function createApiKey(req, res) {
  const name = v.text(
    req.body,
    "name",
    "API key name",
    { required: true, max: 150 }
  );

  const key = `mk_live_${randomToken()}`;
  const prefix = key.slice(0, 14);
  const hash = sha256(key);

  const id = await integrationsModel.createApiKey(
    name,
    prefix,
    hash,
    today()
  );

  await logActivity(
    req,
    "Create",
    MODULE,
    `Created API key ${name}`
  );

  const row = await integrationsModel.findApiKey(id);

  // Return the complete key only at creation time.
  res.status(201).json({
    success: true,
    data: {
      ...apiKeyJson(row),
      key,
    },
  });
}

// PATCH /api/integrations/api-keys/:id/status
async function updateApiKeyStatus(req, res) {
  const status = v.oneOf(
    req.body,
    "status",
    "Status",
    API_KEY_STATUS_OPTIONS
  );

  const row = await integrationsModel.updateApiKeyStatus(
    req.params.id,
    status
  );

  await logActivity(
    req,
    "Update",
    MODULE,
    `Changed API key ${row.name} status to ${status}`
  );

  res.json({
    success: true,
    data: apiKeyJson(row),
  });
}

// DELETE /api/integrations/api-keys/:id
async function removeApiKey(req, res) {
  await integrationsModel.deleteApiKey(req.params.id);

  await logActivity(
    req,
    "Delete",
    MODULE,
    "Deleted an API key"
  );

  res.json({ success: true });
}

module.exports = {
  asyncHandler,
  webhookJson,
  apiKeyJson,
  readService,
  getAll,
  saveService,
  deleteService,
  createWebhook,
  updateWebhookStatus,
  removeWebhook,
  createApiKey,
  updateApiKeyStatus,
  removeApiKey,
};
