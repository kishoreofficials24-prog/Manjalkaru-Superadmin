
const express = require("express");
const controller = require("./invoicesController");

const router = express.Router();

// GET /api/invoices
router.get("/", controller.getAll);

// GET /api/invoices/:id/payments
// Keep the specific route before /:id for readability.
router.get("/:id/payments", controller.getPayments);

// POST /api/invoices/:id/payments
router.post("/:id/payments", controller.recordPayment);

// GET /api/invoices/:id
router.get("/:id", controller.getById);

// POST /api/invoices
router.post("/", controller.create);

// PUT /api/invoices/:id
router.put("/:id", controller.update);

// DELETE /api/invoices/:id
router.delete("/:id", controller.remove);

module.exports = router;
