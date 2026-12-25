
const express = require("express");
const controller = require("./featuresController");

const router = express.Router();
const asyncHandler = controller.asyncHandler;

// Get feature catalogue, plan defaults and client access
router.get(
  "/",
  asyncHandler(controller.getAll)
);

// Update a plan's default feature setting
router.put(
  "/plan-defaults",
  asyncHandler(controller.updatePlanDefault)
);

// Add a client/product access assignment
router.post(
  "/access",
  asyncHandler(controller.createClientAccess)
);

// Enable or disable a feature override for a client
router.put(
  "/access/:id/overrides/:featureId",
  asyncHandler(controller.updateClientOverride)
);

// Remove an override and revert to the plan default
router.delete(
  "/access/:id/overrides/:featureId",
  asyncHandler(controller.deleteClientOverride)
);

// Remove a client access assignment
router.delete(
  "/access/:id",
  asyncHandler(controller.deleteClientAccess)
);

// Create a feature
router.post(
  "/",
  asyncHandler(controller.create)
);

// Update a feature
router.put(
  "/:id",
  asyncHandler(controller.update)
);

// Change feature status
router.patch(
  "/:id/status",
  asyncHandler(controller.updateStatus)
);

// Delete a feature
router.delete(
  "/:id",
  asyncHandler(controller.remove)
);

module.exports = router;
