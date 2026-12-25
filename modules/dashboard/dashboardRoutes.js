
const express = require("express");
const controller = require("./dashboardController");

const router = express.Router();

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// GET /api/dashboard
router.get("/", asyncHandler(controller.getDashboard));

module.exports = router;
