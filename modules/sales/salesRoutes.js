
const express = require("express");
const salesController = require("./salesController");

const router = express.Router();

router.get("/", salesController.getAll);
router.get("/:id", salesController.getById);
router.post("/", salesController.create);
router.put("/:id", salesController.update);
router.patch("/:id/mark-paid", salesController.markPaid);
router.delete("/:id", salesController.remove);

module.exports = router;
