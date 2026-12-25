
const express = require("express");
const controller = require("./leadsController");

const router = express.Router();

// GET /api/leads
router.get("/", controller.getAll);

// PATCH /api/leads/:id/status
router.patch("/:id/status", controller.updateStatus);

// GET /api/leads/:id
router.get("/:id", controller.getById);

// POST /api/leads
router.post("/", controller.create);

// PUT /api/leads/:id
router.put("/:id", controller.update);

// DELETE /api/leads/:id
router.delete("/:id", controller.remove);

module.exports = router;
