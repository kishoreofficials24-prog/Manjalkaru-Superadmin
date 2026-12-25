
/**
 * Data-access layer for AI assistant settings.
 * Uses the project's shared MySQL helper.
 */

const db = require("../../lib/db");

const model = {
  query(sql, params = []) {
    return db.query(sql, params);
  },

  transaction(work) {
    if (typeof db.transaction !== "function") {
      throw new Error("db.transaction is not configured in lib/db.js");
    }

    return db.transaction(work);
  },

  async getTodayUsage(day) {
    const [row] = await db.query(
      "SELECT requests FROM ai_usage WHERE usage_date = ?",
      [day]
    );

    return row || { requests: 0 };
  },

  async getMonthlyUsage(firstDay) {
    const [row] = await db.query(
      `SELECT
         SUM(requests) AS requests,
         SUM(tokens) AS tokens
       FROM ai_usage
       WHERE usage_date >= ?`,
      [firstDay]
    );

    return row || { requests: 0, tokens: 0 };
  },

  async getKnowledgeSources() {
    return db.query("SELECT * FROM ai_knowledge ORDER BY id");
  },

  async createKnowledgeSource({ name, type, source, updatedDate }) {
    const result = await db.query(
      `INSERT INTO ai_knowledge
         (name, source_type, source, status, updated_date)
       VALUES (?, ?, ?, 'Pending', ?)`,
      [name, type, source, updatedDate]
    );

    const [row] = await db.query(
      "SELECT * FROM ai_knowledge WHERE id = ?",
      [result.insertId]
    );

    return row;
  },

  async deleteKnowledgeSource(id) {
    return db.query("DELETE FROM ai_knowledge WHERE id = ?", [id]);
  },

  async getAutomationRules() {
    return db.query("SELECT * FROM ai_rules ORDER BY id");
  },

  async createAutomationRule({ name, trigger, action }) {
    const result = await db.query(
      `INSERT INTO ai_rules
         (name, trigger_event, action_text, status)
       VALUES (?, ?, ?, 'Inactive')`,
      [name, trigger, action]
    );

    return {
      id: result.insertId,
      name,
      trigger,
      action,
      status: "Inactive",
    };
  },

  async getAutomationRuleById(id) {
    const [row] = await db.query(
      "SELECT * FROM ai_rules WHERE id = ?",
      [id]
    );

    return row || null;
  },

  async updateAutomationRuleStatus(id, status) {
    return db.query(
      "UPDATE ai_rules SET status = ? WHERE id = ?",
      [status, id]
    );
  },

  async deleteAutomationRule(id) {
    return db.query("DELETE FROM ai_rules WHERE id = ?", [id]);
  },
};

module.exports = model;
