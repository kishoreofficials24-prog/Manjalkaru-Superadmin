
/**
 * Routes for AI assistant settings.
 *
 * Base path: /api/settings/ai
 */

const express = require("express");
const router = express.Router();

const controller = require("./aiSettingsController");

const { asyncHandler } = controller;

// GET /api/settings/ai
router.get(
  "/",
  asyncHandler(controller.getAISettings)
);

// PUT /api/settings/ai
router.put(
  "/",
  asyncHandler(controller.updateAISettings)
);

// POST /api/settings/ai/knowledge
router.post(
  "/knowledge",
  asyncHandler(controller.createKnowledgeSource)
);

// DELETE /api/settings/ai/knowledge/:id
router.delete(
  "/knowledge/:id",
  asyncHandler(controller.deleteKnowledgeSource)
);

// POST /api/settings/ai/rules
router.post(
  "/rules",
  asyncHandler(controller.createAutomationRule)
);

// PATCH /api/settings/ai/rules/:id/status
router.patch(
  "/rules/:id/status",
  asyncHandler(controller.updateAutomationRuleStatus)
);

// DELETE /api/settings/ai/rules/:id
router.delete(
  "/rules/:id",
  asyncHandler(controller.deleteAutomationRule)
);

module.exports = router;
