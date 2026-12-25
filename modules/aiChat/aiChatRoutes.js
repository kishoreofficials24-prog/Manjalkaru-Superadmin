
/**
 * Routes for the aiChat module.
 *
 * Expected mount path: /api/ai
 * Final endpoint: POST /api/ai/chat
 */

const express = require("express");
const router = express.Router();

const controller = require("./aiChatController");

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// POST /api/ai/chat
router.post("/chat", asyncHandler(controller.chat));

module.exports = router;
