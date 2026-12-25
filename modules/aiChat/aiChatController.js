
/**
 * Controller for the AI chat endpoint.
 */

const OpenAI = require("openai");

const model = require("./aiChatModel");
const { HttpError } = require("../../lib/utils");
const { decrypt } = require("../../lib/security");
const { readRaw, getSettings } = require("../../lib/settings");
const { MANJALKARU_KNOWLEDGE } = require("../../lib/aiKnowledge");

/**
 * Read the API key saved in AI Settings first.
 * Fall back to OPENAI_API_KEY from .env.
 */
async function readApiKey() {
  const saved = (await readRaw("ai_key"))?.value;
  return saved ? decrypt(saved) : process.env.OPENAI_API_KEY;
}

/**
 * POST /api/ai/chat
 * Body: { message, language, history }
 */
async function chat(req, res) {
  const settings = await getSettings("ai");

  if (!settings.enabled) {
    throw new HttpError(
      403,
      "AI assistant is turned off in AI Assistant Settings."
    );
  }

  if (settings.provider !== "OpenAI") {
    throw new HttpError(
      503,
      `${settings.provider} is not connected yet. Select OpenAI in AI Assistant Settings.`
    );
  }

  const apiKey = await readApiKey();

  if (!apiKey) {
    throw new HttpError(503, "OpenAI API key is not configured.");
  }

  const {
    message,
    language = "en",
    history = [],
  } = req.body || {};

  if (typeof message !== "string" || !message.trim()) {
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

  if (!Array.isArray(history) || history.length > 200) {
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

  // Record the request and enforce the configured usage limits.
  const day = await model.checkLimits(settings);

  const useEnvModel = ["provider-default", "custom"].includes(
    settings.model
  );

  const selectedModel = useEnvModel
    ? process.env.OPENAI_MODEL || "gpt-4.1"
    : settings.model;

  let response;

  try {
    const client = new OpenAI({ apiKey });

    response = await client.responses.create({
      model: selectedModel,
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
      ...(selectedModel.startsWith("gpt-4.1")
        ? { temperature: Number(settings.temperature) }
        : {}),
    });
  } catch (error) {
    console.error("ManjalKaru AI Error:", error.message);

    throw new HttpError(
      502,
      "AI service failed. Please try again."
    );
  }

  await model.addTokenUsage(
    day,
    response.usage?.total_tokens || 0
  );

  return res.json({
    success: true,
    message: response.output_text || settings.fallbackMessage,
  });
}

module.exports = {
  chat,
};
