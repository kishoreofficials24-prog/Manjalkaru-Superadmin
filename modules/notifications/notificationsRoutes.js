
const express = require("express");
const controller = require("./notificationsController");

const router = express.Router();

router.get("/", controller.getAll);
router.patch("/:id/publish", controller.publish);
router.get("/:id", controller.getById);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.remove);

module.exports = router;
