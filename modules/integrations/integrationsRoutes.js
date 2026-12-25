
const express = require("express");
const controller = require("./integrationsController");

const router = express.Router();
const wrap = controller.asyncHandler;

// Get saved integrations, webhooks and API keys
router.get(
  "/",
  wrap(controller.getAll)
);

// Save integration credentials
router.put(
  "/services/:name",
  wrap(controller.saveService)
);

// Remove an integration
router.delete(
  "/services/:name",
  wrap(controller.deleteService)
);

// Create a webhook
router.post(
  "/webhooks",
  wrap(controller.createWebhook)
);

// Update webhook status
router.patch(
  "/webhooks/:id/status",
  wrap(controller.updateWebhookStatus)
);

// Delete a webhook
router.delete(
  "/webhooks/:id",
  wrap(controller.removeWebhook)
);

// Create an API key
router.post(
  "/api-keys",
  wrap(controller.createApiKey)
);

// Update API key status
router.patch(
  "/api-keys/:id/status",
  wrap(controller.updateApiKeyStatus)
);

// Delete an API key
router.delete(
  "/api-keys/:id",
  wrap(controller.removeApiKey)
);

module.exports = router;
