// AI CHAT  ->  /api/ai/chat   (login required)
const express = require("express");
const OpenAI = require("openai");
const db = require("../lib/db");
const { decrypt } = require("../lib/security");
const { HttpError, today } = require("../lib/utils");
const { readRaw, getSettings } = require("../lib/settings");
const { MANJALKARU_KNOWLEDGE } = require("../lib/aiKnowledge");

const router = express.Router();

// Key saved in AI Assistant Settings is used first, then OPENAI_API_KEY from .env.
async function readApiKey() {
  const saved = (await readRaw("ai_key")).value;
  return saved ? decrypt(saved) : process.env.OPENAI_API_KEY;
}

// Counts the request first, so the daily and monthly limits cannot be crossed.
async function checkLimits(settings) {
  const day = today();
  const [todayRow] = await db.query("SELECT requests FROM ai_usage WHERE usage_date = ?", [day]);
  const [monthRow] = await db.query("SELECT SUM(requests) AS total FROM ai_usage WHERE usage_date >= ?", [
    `${day.slice(0, 7)}-01`,
  ]);
  if ((todayRow?.requests || 0) >= Number(settings.dailyLimit)) {
    throw new HttpError(429, "Today's AI request limit is over.");
  }
  if ((Number(monthRow.total) || 0) >= Number(settings.monthlyLimit)) {
    throw new HttpError(429, "This month's AI request limit is over.");
  }
  await db.query(
    `INSERT INTO ai_usage (usage_date, requests, tokens) VALUES (?, 1, 0)
     ON DUPLICATE KEY UPDATE requests = requests + 1`,
    [day]
  );
  return day;
}

// POST /api/ai/chat   body: { message, language, history }
router.post("/chat", async (req, res) => {
  const settings = await getSettings("ai");
  if (!settings.enabled) throw new HttpError(403, "AI assistant is turned off in AI Assistant Settings.");
  if (settings.provider !== "OpenAI") {
    throw new HttpError(503, `${settings.provider} is not connected yet. Select OpenAI in AI Assistant Settings.`);
  }
  const apiKey = await readApiKey();
  if (!apiKey) throw new HttpError(503, "OpenAI API key is not configured.");

  const {
    message,
    language = "en",
    history = [],
  } = req.body || {};

  if (
    typeof message !== "string" ||
    !message.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid message.",
    });
  }

  if (!["en", "ta"].includes(language)) {
    return res.status(400).json({
      success: false,
      message: "Unsupported language.",
    });
  }

  if (
    !Array.isArray(history) ||
    history.length > 200
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid conversation history.",
    });
  }

  const safeHistory = history
    .filter(
      (item) =>
        item &&
        ["user", "assistant"].includes(item.role) &&
        typeof item.content === "string"
    )
    .slice(-20)
    .map((item) => ({
      role: item.role,
      content: item.content.slice(0, 4000),
    }));

  safeHistory.push({
    role: "user",
    content: message.trim().slice(0, 4000),
  });

  const languageInstruction =
    language === "ta"
      ? "Prefer natural Tamil or Tanglish according to the user's message."
      : "Prefer clear, natural English unless the user writes in Tamil or Tanglish.";

  const day = await checkLimits(settings);
  const useEnvModel = ["provider-default", "custom"].includes(settings.model);
  const model = useEnvModel ? process.env.OPENAI_MODEL || "gpt-4.1" : settings.model;

  let response;
  try {
    response = await new OpenAI({ apiKey }).responses.create({
      model,
      instructions: `
        ${MANJALKARU_KNOWLEDGE}

        ASSISTANT NAME: ${settings.assistantName}
        RESPONSE STYLE: ${settings.responseStyle}
        RESPONSE LENGTH: ${settings.maxResponseLength}

        CURRENT RESPONSE LANGUAGE:
        ${languageInstruction}
      `,
      input: safeHistory,
      max_output_tokens: Number(settings.maxTokens),
      // Only the GPT-4.1 models in the settings list are sure to accept temperature.
      ...(model.startsWith("gpt-4.1") ? { temperature: Number(settings.temperature) } : {}),
    });
  } catch (error) {
    console.error("ManjalKaru AI Error:", error.message);
    throw new HttpError(502, "AI service failed. Please try again.");
  }

  await db.query("UPDATE ai_usage SET tokens = tokens + ? WHERE usage_date = ?", [
    response.usage?.total_tokens || 0,
    day,
  ]);
  res.json({ success: true, message: response.output_text || settings.fallbackMessage });
});

module.exports = router;
