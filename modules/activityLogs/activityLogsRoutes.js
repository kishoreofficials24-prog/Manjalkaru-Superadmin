const express = require("express");
const controller = require("./activityLogsController");
const { asyncHandler } = require("./activityLogsUtils");

const router = express.Router();

router.get("/", asyncHandler(controller.getActivityLogs));
router.get("/:id", asyncHandler(controller.getActivityLogById));

module.exports = router;