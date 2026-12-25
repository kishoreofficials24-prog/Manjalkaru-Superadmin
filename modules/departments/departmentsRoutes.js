
const express = require("express");
const controller = require("./departmentsController");

const router = express.Router();

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

router.get("/", asyncHandler(controller.getAll));

router.get("/:id", asyncHandler(controller.getById));

router.post("/", asyncHandler(controller.create));

router.put("/:id", asyncHandler(controller.update));

router.patch(
  "/:id/status",
  asyncHandler(controller.updateStatus)
);

router.delete("/:id", asyncHandler(controller.remove));

module.exports = router;
