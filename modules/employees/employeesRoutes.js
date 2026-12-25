
const express = require("express");
const employeesController = require("./employeesController");

const router = express.Router();
const { asyncHandler } = employeesController;

// GET all employees
router.get(
  "/",
  asyncHandler(employeesController.getAll)
);

// GET employee by ID
router.get(
  "/:id",
  asyncHandler(employeesController.getById)
);

// Create employee
router.post(
  "/",
  asyncHandler(employeesController.create)
);

// Update employee
router.put(
  "/:id",
  asyncHandler(employeesController.update)
);

// Delete employee
router.delete(
  "/:id",
  asyncHandler(employeesController.remove)
);

module.exports = router;
