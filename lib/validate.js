// Reads one field from the request body and checks it.
// Every function throws a 400 error with a clear message when the value is wrong.

const { HttpError, roundMoney } = require("./utils");

function text(body, key, label, { required = false, max = 255 } = {}) {
  const raw = body?.[key];
  if (raw !== undefined && raw !== null && !["string", "number"].includes(typeof raw)) {
    throw new HttpError(400, `${label} is not valid.`);
  }
  const value = String(raw ?? "").trim();
  if (required && !value) throw new HttpError(400, `${label} is required.`);
  if (value.length > max) throw new HttpError(400, `${label} must be ${max} characters or less.`);
  return value;
}

function email(body, key, label, { required = false } = {}) {
  const value = text(body, key, label, { required, max: 150 });
  if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw new HttpError(400, "Please enter a valid email address.");
  }
  return value;
}

function oneOf(body, key, label, options, fallback) {
  const value = text(body, key, label) || fallback;
  if (!options.includes(value)) throw new HttpError(400, `${label} is not valid.`);
  return value;
}

function date(body, key, label, { required = false } = {}) {
  const value = text(body, key, label, { required, max: 10 });
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  const valid =
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value;
  if (!valid) throw new HttpError(400, `${label} is not a valid date.`);
  return value;
}

function money(body, key, label, { required = false } = {}) {
  const raw = text(body, key, label, { required, max: 30 });
  const value = raw === "" ? 0 : Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > 999999999999) {
    throw new HttpError(400, `${label} must be a valid amount of zero or more.`);
  }
  return roundMoney(value);
}

function int(body, key, label, { min = 0, max = 2147483647 } = {}) {
  const raw = text(body, key, label, { max: 20 });
  const value = raw === "" ? min : Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new HttpError(400, `${label} must be a whole number from ${min} to ${max}.`);
  }
  return value;
}

const bool = (body, key) => body?.[key] === true || body?.[key] === 1;

function list(body, key, label) {
  const value = body?.[key] ?? [];
  if (!Array.isArray(value) || value.length > 100) {
    throw new HttpError(400, `${label} is not valid.`);
  }
  return value.map((item) => String(item).trim().slice(0, 300)).filter(Boolean);
}

module.exports = { text, email, oneOf, date, money, int, bool, list };
