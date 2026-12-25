// Default values and read/write for the three settings pages.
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
    fallbackMessage: "I'm unable to answer that right now. Please contact support.",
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

async function readRaw(name) {
  const [row] = await db.query("SELECT settings FROM app_settings WHERE name = ?", [name]);
  return row ? JSON.parse(row.settings) : {};
}

async function writeRaw(name, value) {
  await db.query(
    `INSERT INTO app_settings (name, settings) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE settings = VALUES(settings)`,
    [name, JSON.stringify(value)]
  );
}

// Defaults + saved values. Only known keys are returned.
async function getSettings(name) {
  const saved = await readRaw(name);
  return Object.fromEntries(
    Object.entries(DEFAULTS[name]).map(([key, value]) => [key, saved[key] ?? value])
  );
}

// Keeps only known keys, and each value keeps the type of its default.
function cleanSettings(name, body = {}) {
  return Object.fromEntries(
    Object.entries(DEFAULTS[name]).map(([key, fallback]) => {
      const value = body[key] ?? fallback;
      if (typeof fallback === "boolean") return [key, value === true];
      const textValue = String(value).trim();
      if (textValue.length > 1000) throw new HttpError(400, `${key} is too long.`);
      return [key, textValue];
    })
  );
}

function checkRange(settings, key, min, max, message) {
  const value = Number(settings[key]);
  if (settings[key] === "" || !Number.isFinite(value) || value < min || value > max) {
    throw new HttpError(400, message);
  }
}

module.exports = { DEFAULTS, readRaw, writeRaw, getSettings, cleanSettings, checkRange };
