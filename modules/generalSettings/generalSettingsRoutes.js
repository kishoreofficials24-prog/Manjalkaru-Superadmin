
const express = require("express");
const controller = require("./generalSettingsController");

const router = express.Router();
const wrap = controller.asyncHandler;

// GET /api/settings/general
router.get(
  "/",
  wrap(controller.getGeneral)
);

// PUT /api/settings/general
router.put(
  "/",
  wrap(controller.updateGeneral)
);

// POST /api/settings/general/logo
router.post(
  "/logo",
  wrap(controller.uploadLogo)
);

// DELETE /api/settings/general/logo
router.delete(
  "/logo",
  wrap(controller.removeLogo)
);

// POST /api/settings/general/reset
router.post(
  "/reset",
  wrap(controller.resetGeneral)
);

module.exports = router;
