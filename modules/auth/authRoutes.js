
const express = require("express");
const controller = require("./authController");

const router = express.Router();

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// POST /api/auth/login
router.post("/login", asyncHandler(controller.login));

// GET /api/auth/me
router.get(
  "/me",
  controller.requireLogin,
  asyncHandler(controller.me)
);

// POST /api/auth/logout
router.post(
  "/logout",
  controller.requireLogin,
  asyncHandler(controller.logout)
);

module.exports = router;
