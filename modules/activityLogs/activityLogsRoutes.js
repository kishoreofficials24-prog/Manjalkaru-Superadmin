
const express = require("express");
const router = express.Router();

const activityLogsController = require("./activityLogsController");

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// GET /api/activity-logs
router.get(
  "/",
  asyncHandler(activityLogsController.getActivityLogs)
);

// GET /api/activity-logs/:id
router.get(
  "/:id",
  asyncHandler(activityLogsController.getActivityLogById)
);

module.exports = router;
