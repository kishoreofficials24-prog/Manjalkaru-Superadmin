const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { encrypt } = require("../lib/security");
const { HttpError, parseId, today } = require("../lib/utils");
const { readRaw, writeRaw, getSettings, cleanSettings, checkRange } = require("../lib/settings");

const router = express.Router();
const MODULE = "System Settings";

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const PERMISSIONS = {
  dashboard: true,
  organizations: true,
  projects: true,
  clients: true,
  products: true,
  sales: false,
  employees: false,
  payments: false,
  licenses: true,
  support: true,
  reports: false,
  settings: false,
};

const knowledgeJson = (row) => ({
  id: row.id,
  name: row.name,
  type: row.source_type,
  source: row.source,
  status: row.status,
  updated: row.updated_date,
});

const ruleJson = (row) => ({
  id: row.id,
  name: row.name,
  trigger: row.trigger_event,
  action: row.action_text,
  status: row.status,
});

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const day = today();
    const [todayUsage] = await db.query(
      "SELECT requests FROM ai_usage WHERE usage_date = ?",
      [day]
    );
    const [monthUsage] = await db.query(
      "SELECT SUM(requests) AS requests, SUM(tokens) AS tokens FROM ai_usage WHERE usage_date >= ?",
      [`${day.slice(0, 7)}-01`]
    );

    const rawKey = await readRaw("ai_key");
    const savedPermissions = await readRaw("ai_permissions");
    const safePermissions =
      savedPermissions && typeof savedPermissions === "object" ? savedPermissions : {};

    res.json({
      success: true,
      data: {
        settings: await getSettings("ai"),
        hasApiKey: Boolean(rawKey?.value),
        permissions: { ...PERMISSIONS, ...safePermissions },
        knowledge: (await db.query("SELECT * FROM ai_knowledge ORDER BY id")).map(knowledgeJson),
        rules: (await db.query("SELECT * FROM ai_rules ORDER BY id")).map(ruleJson),
        usage: {
          today: Number(todayUsage?.requests) || 0,
          month: Number(monthUsage?.requests) || 0,
          tokens: Number(monthUsage?.tokens) || 0,
        },
      },
    });
  })
);

router.put(
  "/",
  asyncHandler(async (req, res) => {
    const settings = cleanSettings("ai", req.body?.settings);
    if (!settings.assistantName) throw new HttpError(400, "Assistant name is required.");
    checkRange(settings, "temperature", 0, 2, "Temperature must be between 0 and 2.");
    checkRange(settings, "dailyLimit", 1, 10000000, "Daily limit must be 1 or more.");
    checkRange(settings, "monthlyLimit", 1, 100000000, "Monthly limit must be 1 or more.");
    checkRange(settings, "maxTokens", 100, 32000, "Maximum tokens must be between 100 and 32000.");

    const apiKey = v.text(req.body, "apiKey", "API key", { max: 500 });

    await writeRaw("ai", settings);
    await writeRaw(
      "ai_permissions",
      Object.fromEntries(
        Object.keys(PERMISSIONS).map((id) => [id, req.body?.permissions?.[id] === true])
      )
    );
    if (apiKey) await writeRaw("ai_key", { value: encrypt(apiKey) });
    await logActivity(req, "Update", MODULE, "Updated AI assistant settings");
    res.json({ success: true });
  })
);

router.post(
  "/knowledge",
  asyncHandler(async (req, res) => {
    const name = v.text(req.body, "name", "Knowledge source name", { required: true, max: 200 });
    const type = v.text(req.body, "type", "Type", { required: true, max: 40 });
    const source = v.text(req.body, "source", "Source", { required: true, max: 150 });
    const result = await db.query(
      "INSERT INTO ai_knowledge (name, source_type, source, status, updated_date) VALUES (?, ?, ?, 'Pending', ?)",
      [name, type, source, today()]
    );
    await logActivity(req, "Create", MODULE, `Added AI knowledge source ${name}`);
    const [row] = await db.query("SELECT * FROM ai_knowledge WHERE id = ?", [result.insertId]);
    res.status(201).json({ success: true, data: knowledgeJson(row) });
  })
);

router.delete(
  "/knowledge/:id",
  asyncHandler(async (req, res) => {
    const result = await db.query("DELETE FROM ai_knowledge WHERE id = ?", [parseId(req.params.id)]);
    if (!result.affectedRows) throw new HttpError(404, "Knowledge source not found.");
    await logActivity(req, "Delete", MODULE, "Removed an AI knowledge source");
    res.json({ success: true });
  })
);

router.post(
  "/rules",
  asyncHandler(async (req, res) => {
    const name = v.text(req.body, "name", "Automation name", { required: true, max: 200 });
    const trigger = v.text(req.body, "trigger", "Trigger", { required: true, max: 80 });
    const action = v.text(req.body, "action", "Action", { required: true, max: 500 });
    const result = await db.query(
      "INSERT INTO ai_rules (name, trigger_event, action_text, status) VALUES (?, ?, ?, 'Inactive')",
      [name, trigger, action]
    );
    await logActivity(req, "Create", MODULE, `Added AI automation rule ${name}`);
    res.status(201).json({
      success: true,
      data: { id: result.insertId, name, trigger, action, status: "Inactive" },
    });
  })
);

router.patch(
  "/rules/:id/status",
  asyncHandler(async (req, res) => {
    const status = v.oneOf(req.body, "status", "Status", ["Active", "Inactive"]);
    const id = parseId(req.params.id);
    const result = await db.query("UPDATE ai_rules SET status = ? WHERE id = ?", [status, id]);
    if (!result.affectedRows) throw new HttpError(404, "Automation rule not found.");
    const [row] = await db.query("SELECT * FROM ai_rules WHERE id = ?", [id]);
    await logActivity(req, "Update", MODULE, `Changed AI rule ${row.name} status to ${status}`);
    res.json({ success: true, data: ruleJson(row) });
  })
);

router.delete(
  "/rules/:id",
  asyncHandler(async (req, res) => {
    const result = await db.query("DELETE FROM ai_rules WHERE id = ?", [parseId(req.params.id)]);
    if (!result.affectedRows) throw new HttpError(404, "Automation rule not found.");
    await logActivity(req, "Delete", MODULE, "Deleted an AI automation rule");
    res.json({ success: true });
  })
);

module.exports = router;