
const express = require("express");
const rolesController = require("./rolesController");

const router = express.Router();

router.get("/", rolesController.getAll);
router.get("/:id", rolesController.getById);
router.post("/", rolesController.create);
router.put("/:id", rolesController.update);
router.patch("/:id/status", rolesController.updateStatus);
router.delete("/:id", rolesController.remove);

module.exports = router;
