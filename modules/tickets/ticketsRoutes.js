
const express = require("express");
const controller = require("./ticketsController");

const router = express.Router();

router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.patch("/:id/status", controller.updateStatus);
router.post("/:id/comments", controller.addComment);
router.delete("/:id", controller.remove);

module.exports = router;
