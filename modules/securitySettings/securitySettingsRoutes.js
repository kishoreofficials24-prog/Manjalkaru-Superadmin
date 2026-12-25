
const express = require("express");
const securitySettingsController = require("./securitySettingsController");

const router = express.Router();

router.get("/", securitySettingsController.getSecurity);
router.put("/", securitySettingsController.updateSecurity);

router.post("/ips", securitySettingsController.addAllowedIp);
router.delete("/ips/:id", securitySettingsController.removeAllowedIp);

router.post("/reset", securitySettingsController.resetSecurity);

module.exports = router;
