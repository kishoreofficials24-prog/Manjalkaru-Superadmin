// Small helpers shared by all route files.

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const TIME_ZONE = process.env.APP_TIMEZONE || "Asia/Kolkata";

// "2026-12-24 16:45:10" in the business time zone
function now() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIME_ZONE,
    dateStyle: "short",
    timeStyle: "medium",
  }).format(new Date());
}

const today = () => now().slice(0, 10);

// "2026-12-24 16:45:10" -> "24/12/2026"
const formatDate = (value) =>
  value ? String(value).slice(0, 10).split("-").reverse().join("/") : "";

// Some pages show IDs such as CL-0001. The number after the prefix is the database id.
const formatId = (id, prefix) => `${prefix}-${String(id).padStart(4, "0")}`;

function parseId(value, prefix = "") {
  const pattern = prefix ? new RegExp(`^${prefix}-(\\d{1,10})$`) : /^(\d{1,10})$/;
  const match = pattern.exec(String(value));
  if (!match) throw new HttpError(400, "Invalid record ID.");
  return Number(match[1]);
}

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

module.exports = { HttpError, now, today, formatDate, formatId, parseId, roundMoney };
