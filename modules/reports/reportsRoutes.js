
const express = require("express");
const reportsController = require("./reportsController");

const router = express.Router();

// GET /api/reports?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get("/", reportsController.getReports);

module.exports = router;
