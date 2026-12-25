
/**
 * Controller for AI assistant settings.
 */

const model = require("./aiSettingsModel");

const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { encrypt } = require("../../lib/security");
const { HttpError, parseId, today } = require("../../lib/utils");

const {
  readRaw,
  writeRaw,
  getSettings,
  cleanSettings,
  checkRange,
} = require("../../lib/settings");

const MODULE = "System Settings";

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

function knowledgeJson(row) {
  return {
    id: row.id,
    name: row.name,
    type: row.source_type,
    source: row.source,
    status: row.status,
    updated: row.updated_date,
  };
}

function ruleJson(row) {
  return {
    id: row.id,
    name: row.name,
    trigger: row.trigger_event,
    action: row.action_text,
    status: row.status,
  };
}

async function getAISettings(req, res) {
  const day = today();
  const firstDay = `${day.slice(0, 7)}-01`;

  const [todayUsage, monthUsage, savedPermissions, savedKey, settings, knowledge, rules] =
    await Promise.all([
      model.getTodayUsage(day),
      model.getMonthlyUsage(firstDay),
      readRaw("ai_permissions"),
      readRaw("ai_key"),
      getSettings("ai"),
      model.getKnowledgeSources(),
      model.getAutomationRules(),
    ]);

  return res.json({
    success: true,
    data: {
      settings,
      hasApiKey: Boolean(savedKey?.value),
      permissions: { ...PERMISSIONS, ...(savedPermissions || {}) },
      knowledge: knowledge.map(knowledgeJson),
      rules: rules.map(ruleJson),
      usage: {
        today: todayUsage?.requests || 0,
        month: Number(monthUsage?.requests) || 0,
        tokens: Number(monthUsage?.tokens) || 0,
      },
    },
  });
}

async function updateAISettings(req, res) {
  const settings = cleanSettings("ai", req.body?.settings);

  if (!settings.assistantName) {
    throw new HttpError(400, "Assistant name is required.");
  }

  checkRange(
    settings,
    "temperature",
    0,
    2,
    "Temperature must be between 0 and 2."
  );

  checkRange(
    settings,
    "dailyLimit",
    1,
    10000000,
    "Daily limit must be 1 or more."
  );

  checkRange(
    settings,
    "monthlyLimit",
    1,
    100000000,
    "Monthly limit must be 1 or more."
  );

  checkRange(
    settings,
    "maxTokens",
    100,
    32000,
    "Maximum tokens must be between 100 and 32000."
  );

  const apiKey = v.text(req.body, "apiKey", "API key", { max: 500 });

  await writeRaw("ai", settings);

  await writeRaw(
    "ai_permissions",
    Object.fromEntries(
      Object.keys(PERMISSIONS).map((id) => [
        id,
        req.body?.permissions?.[id] === true,
      ])
    )
  );

  // Empty API key means keep the existing key.
  if (apiKey) {
    await writeRaw("ai_key", { value: encrypt(apiKey) });
  }

  await logActivity(req, "Update", MODULE, "Updated AI assistant settings");

  return res.json({ success: true });
}

async function createKnowledgeSource(req, res) {
  const name = v.text(req.body, "name", "Knowledge source name", {
    required: true,
    max: 200,
  });

  const type = v.text(req.body, "type", "Type", {
    required: true,
    max: 40,
  });

  const source = v.text(req.body, "source", "Source", {
    required: true,
    max: 150,
  });

  const row = await model.createKnowledgeSource({
    name,
    type,
    source,
    updatedDate: today(),
  });

  await logActivity(
    req,
    "Create",
    MODULE,
    `Added AI knowledge source ${name}`
  );

  return res.status(201).json({
    success: true,
    data: knowledgeJson(row),
  });
}

async function deleteKnowledgeSource(req, res) {
  const id = parseId(req.params.id);
  const result = await model.deleteKnowledgeSource(id);

  if (!result.affectedRows) {
    throw new HttpError(404, "Knowledge source not found.");
  }

  await logActivity(req, "Delete", MODULE, "Removed an AI knowledge source");

  return res.json({ success: true });
}

async function createAutomationRule(req, res) {
  const name = v.text(req.body, "name", "Automation name", {
    required: true,
    max: 200,
  });

  const trigger = v.text(req.body, "trigger", "Trigger", {
    required: true,
    max: 80,
  });

  const action = v.text(req.body, "action", "Action", {
    required: true,
    max: 500,
  });

  const rule = await model.createAutomationRule({ name, trigger, action });

  await logActivity(
    req,
    "Create",
    MODULE,
    `Added AI automation rule ${name}`
  );

  return res.status(201).json({
    success: true,
    data: rule,
  });
}

async function updateAutomationRuleStatus(req, res) {
  const status = v.oneOf(req.body, "status", "Status", [
    "Active",
    "Inactive",
  ]);

  const id = parseId(req.params.id);

  const existingRule = await model.getAutomationRuleById(id);

  if (!existingRule) {
    throw new HttpError(404, "Automation rule not found.");
  }

  await model.updateAutomationRuleStatus(id, status);

  const updatedRule = await model.getAutomationRuleById(id);

  await logActivity(
    req,
    "Update",
    MODULE,
    `Changed AI rule ${updatedRule.name} status to ${status}`
  );

  return res.json({
    success: true,
    data: ruleJson(updatedRule),
  });
}

async function deleteAutomationRule(req, res) {
  const id = parseId(req.params.id);
  const result = await model.deleteAutomationRule(id);

  if (!result.affectedRows) {
    throw new HttpError(404, "Automation rule not found.");
  }

  await logActivity(req, "Delete", MODULE, "Deleted an AI automation rule");

  return res.json({ success: true });
}

/**
 * Wrap async handlers and forward rejected promises to Express.
 */
function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = {
  asyncHandler,
  getAISettings,
  updateAISettings,
  createKnowledgeSource,
  deleteKnowledgeSource,
  createAutomationRule,
  updateAutomationRuleStatus,
  deleteAutomationRule,
};
