
const express = require("express");
const controller = require("./licensesController");

const router = express.Router();

// GET /api/licenses
router.get("/", controller.getAll);

// PATCH /api/licenses/:id/status
router.patch("/:id/status", controller.updateStatus);

// PATCH /api/licenses/:id/renew
router.patch("/:id/renew", controller.renew);

// PATCH /api/licenses/:id/devices
router.patch("/:id/devices", controller.updateDevices);

// GET /api/licenses/:id
router.get("/:id", controller.getById);

// POST /api/licenses
router.post("/", controller.create);

// PUT /api/licenses/:id
router.put("/:id", controller.update);

// DELETE /api/licenses/:id
router.delete("/:id", controller.remove);

module.exports = router;
