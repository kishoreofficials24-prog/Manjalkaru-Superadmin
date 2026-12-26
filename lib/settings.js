
// Default values and read/write for the settings pages.
const db = require("./db");
const { HttpError } = require("./utils");

const DEFAULTS = {
  general: {
    companyName: "ManjalKaru",
    legalName: "ManjalKaru Technologies",
    tagline: "Technology for Growing Businesses",
    registrationNumber: "",
    website: "",
    email: "",
    phone: "",
    alternatePhone: "",
    address: "",
    city: "Natham",
    state: "Tamil Nadu",
    country: "India",
    postalCode: "",
    currency: "INR",
    currencySymbol: "₹",
    timezone: "Asia/Kolkata",
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12-hour",
    language: "English",
    financialYear: "April - March",
    platformName: "ManjalKaru Super Admin",
    supportEmail: "",
    supportPhone: "",
    maintenanceMode: false,
    emailNotifications: true,
    systemNotifications: true,
    showCompanyLogo: true,
    compactSidebar: false,
    defaultLandingPage: "Dashboard",
  },

  security: {
    minPasswordLength: "8",
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecial: true,
    passwordExpiry: "90",
    preventPasswordReuse: true,
    passwordHistory: "5",
    maxLoginAttempts: "5",
    lockoutDuration: "15",
    notifyFailedLogins: true,
    captchaAfterFailures: true,
    sessionTimeout: "30",
    maxConcurrentSessions: "3",
    rememberMe: false,
    forceLogoutOnPasswordChange: true,
    twoFactorEnabled: false,
    twoFactorForAdmins: true,
    twoFactorMethod: "Authenticator App",
    notifyNewDevice: true,
    notifyPasswordChange: true,
    notifySuspiciousLogin: true,
    notifyAccountLockout: true,
    restrictByIP: false,
  },

  ai: {
    assistantName: "ManjalKaru AI",
    enabled: true,
    welcomeMessage: "Hello! How can I help you today?",
    defaultLanguage: "English",
    responseStyle: "Professional & Friendly",
    temperature: "0.7",
    maxResponseLength: "Medium",
    fallbackMessage:
      "I'm unable to answer that right now. Please contact support.",
    provider: "OpenAI",
    model: "provider-default",
    endpoint: "",
    dailyLimit: "1000",
    monthlyLimit: "25000",
    maxTokens: "2000",
    usageAlerts: true,
    approvalRequired: true,
    allowExternalData: false,
    saveConversationHistory: true,
    allowFileKnowledge: true,
  },
};

// Settings pages and raw storage keys are separate.
// "logo" is stored in app_settings but is not a settings page.
const SETTINGS_NAMES = new Set(Object.keys(DEFAULTS));
const STORAGE_NAMES = new Set([...SETTINGS_NAMES, "logo"]);

function validateSettingsName(name) {
  if (!SETTINGS_NAMES.has(name)) {
    throw new HttpError(400, "Invalid settings category.");
  }
}

function validateStorageName(name) {
  if (!STORAGE_NAMES.has(name)) {
    throw new HttpError(400, "Invalid settings storage key.");
  }
}

async function readRaw(name) {
  validateStorageName(name);

  const [row] = await db.query(
    "SELECT settings FROM app_settings WHERE name = ?",
    [name]
  );

  if (!row) {
    return {};
  }

  let value = row.settings;

  // mysql2 may return a JSON column as an object or a JSON string.
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      throw new HttpError(500, `Saved ${name} settings contain invalid JSON.`);
    }
  }

  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new HttpError(500, `Saved ${name} settings have an invalid format.`);
  }

  return value;
}

async function writeRaw(name, value) {
  validateStorageName(name);

  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new HttpError(400, "Settings must be a valid object.");
  }

  await db.query(
    `INSERT INTO app_settings (name, settings)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE settings = VALUES(settings)`,
    [name, JSON.stringify(value)]
  );
}

// Return defaults merged with saved values.
// Only keys defined for the selected settings page are returned.
async function getSettings(name) {
  validateSettingsName(name);

  const saved = await readRaw(name);

  return Object.fromEntries(
    Object.entries(DEFAULTS[name]).map(([key, fallback]) => {
      const value = saved[key];

      if (typeof fallback === "boolean") {
        return [
          key,
          typeof value === "boolean" ? value : fallback,
        ];
      }

      if (value === null || value === undefined) {
        return [key, fallback];
      }

      if (
        typeof value !== "string" &&
        typeof value !== "number"
      ) {
        return [key, fallback];
      }

      return [key, String(value)];
    })
  );
}

// Keep only known keys and preserve the default value types.
function cleanSettings(name, body = {}) {
  validateSettingsName(name);

  if (
    body === null ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    throw new HttpError(400, "Settings body must be an object.");
  }

  return Object.fromEntries(
    Object.entries(DEFAULTS[name]).map(([key, fallback]) => {
      const value = body[key] ?? fallback;

      if (typeof fallback === "boolean") {
        if (typeof value === "boolean") {
          return [key, value];
        }

        if (value === "true") return [key, true];
        if (value === "false") return [key, false];

        throw new HttpError(400, `${key} must be true or false.`);
      }

      const textValue = String(value).trim();

      if (textValue.length > 1000) {
        throw new HttpError(400, `${key} is too long.`);
      }

      return [key, textValue];
    })
  );
}

function checkRange(settings, key, min, max, message) {
  const value = Number(settings[key]);

  if (
    settings[key] === "" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  ) {
    throw new HttpError(400, message);
  }
}

module.exports = {
  DEFAULTS,
  readRaw,
  writeRaw,
  getSettings,
  cleanSettings,
  checkRange,
};
