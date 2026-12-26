
const OpenAI = require("openai");
const model = require("./aiChatModel");
const { HttpError } = require("../../lib/utils");
const { decrypt } = require("../../lib/security");
const { readRaw, getSettings } = require("../../lib/settings");
const { MANJALKARU_KNOWLEDGE } = require("../../lib/aiKnowledge");

// --------------------------------------------------
// READ OPENAI API KEY
// --------------------------------------------------

async function readApiKey() {
  const saved = (await readRaw("ai_key"))?.value;

  if (!saved) {
    return process.env.OPENAI_API_KEY;
  }

  try {
    return decrypt(saved) || process.env.OPENAI_API_KEY;
  } catch (error) {
    console.error(
      "Failed to decrypt saved AI key:",
      error.message
    );

    return process.env.OPENAI_API_KEY;
  }
}

// --------------------------------------------------
// AI CHAT CONTROLLER
// --------------------------------------------------

async function chat(req, res) {
  // 1. Read AI settings
  const settings = await getSettings("ai");

  if (!settings || !settings.enabled) {
    throw new HttpError(
      403,
      "AI assistant is turned off in AI Assistant Settings."
    );
  }

  // 2. Check AI provider
  if (settings.provider !== "OpenAI") {
    throw new HttpError(
      503,
      `${settings.provider || "Selected provider"} is not connected yet. Select OpenAI in AI Assistant Settings.`
    );
  }

  // 3. Read API key
  const apiKey = await readApiKey();

  if (!apiKey || !String(apiKey).trim()) {
    throw new HttpError(
      503,
      "OpenAI API key is not configured."
    );
  }

  // 4. Validate request
  const {
    message,
    language = "en",
    history = [],
  } = req.body || {};

  if (
    typeof message !== "string" ||
    !message.trim()
  ) {
    throw new HttpError(
      400,
      "Please enter a valid message."
    );
  }

  if (!["en", "ta"].includes(language)) {
    throw new HttpError(
      400,
      "Unsupported language. Use en or ta."
    );
  }

  if (!Array.isArray(history) || history.length > 200) {
    throw new HttpError(
      400,
      "Invalid conversation history."
    );
  }

  const trimmedMessage = message.trim().slice(0, 4000);

  // 5. Sanitize conversation history
  const safeHistory = history
    .filter(
      (item) =>
        item &&
        ["user", "assistant"].includes(item.role) &&
        typeof item.content === "string" &&
        item.content.trim().length > 0
    )
    .slice(-20)
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, 4000),
    }));

  // Add the current message exactly once.
  const lastItem = safeHistory[safeHistory.length - 1];

  if (
    !lastItem ||
    lastItem.role !== "user" ||
    lastItem.content !== trimmedMessage
  ) {
    safeHistory.push({
      role: "user",
      content: trimmedMessage,
    });
  }

  // 6. Set response language and assistant behavior
  const languageInstruction =
    language === "ta"
      ? "Reply naturally in Tamil or Tanglish, matching the user's language. Use English technical terms when helpful."
      : "Reply in clear, natural English unless the user writes in Tamil or Tanglish. Match the language of the user's message.";

  const instructions = `
${MANJALKARU_KNOWLEDGE}

ASSISTANT NAME:
${settings.assistantName || "Manj"}

RESPONSE STYLE:
${settings.responseStyle || "Helpful and concise"}

RESPONSE LENGTH:
${settings.maxResponseLength || "Short"}

LANGUAGE INSTRUCTIONS:
${languageInstruction}

GENERAL RULES:
- Answer the user's actual question.
- Keep answers clear and helpful.
- Use the conversation history when relevant.
- Do not invent information when you are unsure.
- Do not reveal API keys, secrets, or internal configuration.
  `.trim();

  // 7. Determine model and output settings
  const configuredModel = String(
    settings.model || "provider-default"
  ).trim();

  const useEnvModel = [
    "provider-default",
    "custom",
  ].includes(configuredModel);

  const selectedModel = useEnvModel
    ? String(
        process.env.OPENAI_MODEL || "gpt-4.1"
      ).trim()
    : configuredModel;

  const parsedMaxTokens = Number(settings.maxTokens);

  const maxOutputTokens =
    Number.isFinite(parsedMaxTokens) &&
    parsedMaxTokens > 0
      ? Math.min(Math.floor(parsedMaxTokens), 4096)
      : 800;

  const parsedTemp = Number(settings.temperature);

  const supportsTemperature =
    selectedModel.startsWith("gpt-4.1") ||
    selectedModel.startsWith("gpt-4o");

  // 8. Request AI response
  let response;

  try {
    const client = new OpenAI({
      apiKey: String(apiKey).trim(),
      timeout: 60000,
      maxRetries: 1,
    });

    response = await client.responses.create({
      model: selectedModel,
      instructions,
      input: safeHistory,
      max_output_tokens: maxOutputTokens,

      ...(supportsTemperature &&
      Number.isFinite(parsedTemp)
        ? {
            temperature: Math.max(
              0,
              Math.min(parsedTemp, 2)
            ),
          }
        : {}),
    });
  } catch (error) {
    console.error(
      "Manj AI Error:",
      error.status || "",
      error.message
    );

    throw new HttpError(
      502,
      "AI service failed. Check the OpenAI API key, model configuration, and API account availability."
    );
  }

  // 9. Extract generated text
  const answer =
    typeof response?.output_text === "string"
      ? response.output_text.trim()
      : "";

  const fallbackMessage =
    typeof settings.fallbackMessage === "string"
      ? settings.fallbackMessage.trim()
      : "";

  if (!answer && !fallbackMessage) {
    console.error(
      "Manj AI returned no text.",
      "Model:",
      selectedModel,
      "Status:",
      response?.status
    );

    throw new HttpError(
      502,
      "The AI returned an empty response. Please try again."
    );
  }

  const finalMessage = answer || fallbackMessage;

  // 10. Record token usage without breaking the response
  try {
    const day = await model.checkLimits(settings);

    await model.addTokenUsage(
      day,
      response?.usage?.total_tokens || 0
    );
  } catch (error) {
    console.error(
      "Failed to record AI token usage:",
      error.message
    );
  }

  // 11. Return the response expected by the frontend
  return res.json({
    success: true,
    message: finalMessage,
  });
}

module.exports = { chat };
