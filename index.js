
// MANJALKARU SUPER ADMIN BACKEND

const path = require("path");
const express = require("express");
const cors = require("cors");
const config = require("./lib/config");
const { requireLogin } = require("./middleware/auth");

const app = express();

app.disable("x-powered-by");

// Set TRUST_PROXY=1 in .env only when the server runs
// behind Nginx or a hosting proxy.
if (process.env.TRUST_PROXY) {
  app.set("trust proxy", Number(process.env.TRUST_PROXY));
}

// Middleware
app.use(cors({ origin: config.corsOrigins }));

// Allow larger JSON payload for logo uploads.
app.use(
  "/api/settings/general/logo",
  express.json({ limit: "8mb" })
);

app.use(express.json({ limit: "1mb" }));

// Static uploads
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"), {
    index: false,
  })
);

// ==================================================
// OPEN ROUTES (NO LOGIN REQUIRED)
// ==================================================

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    service: "ManjalKaru Super Admin",
    status: "online",
  });
});

// Authentication
app.use("/api/auth", require("./routes/auth"));

// ==================================================
// LOGIN REQUIRED FOR ALL ROUTES BELOW
// ==================================================

app.use("/api", requireLogin);

// ==================================================
// DASHBOARD
// ==================================================

app.use("/api/dashboard", require("./routes/dashboard"));

// ==================================================
// BUSINESS MANAGEMENT
// ==================================================

app.use("/api/organizations", require("./routes/organizations"));
app.use("/api/projects", require("./routes/projects"));
app.use("/api/products", require("./routes/products"));
app.use("/api/clients", require("./routes/clients"));
app.use("/api/sales", require("./routes/sales"));
app.use("/api/leads", require("./routes/leads"));
app.use("/api/contracts", require("./routes/contracts"));

// ==================================================
// CONTROL CENTER
// ==================================================

app.use(
  "/api/subscriptions",
  require("./modules/subscriptions/subscriptionsRoutes")
);

app.use(
  "/api/plans",
  require("./modules/plans/plansRoutes")
);

app.use("/api/features", require("./routes/features"));
app.use("/api/licenses", require("./routes/licenses"));
app.use("/api/invoices", require("./routes/invoices"));

// ==================================================
// TEAM MANAGEMENT
// ==================================================

app.use("/api/employees", require("./routes/employees"));
app.use("/api/roles", require("./routes/roles"));
app.use("/api/departments", require("./routes/departments"));

// ==================================================
// OPERATIONS
// ==================================================

app.use(
  "/api/tickets",
  require("./modules/tickets/ticketsRoutes")
);

app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/reports", require("./routes/reports"));

// ==================================================
// ACTIVITY LOGS — MODULAR ROUTE
// ==================================================

app.use(
  "/api/activity-logs",
  require("./modules/activityLogs/activityLogsRoutes")
);

// ==================================================
// SETTINGS
// ==================================================

app.use(
  "/api/settings/general",
  require("./routes/generalSettings")
);

app.use(
  "/api/settings/security",
  require("./routes/securitySettings")
);

app.use(
  "/api/settings/ai",
  require("./routes/aiSettings")
);

app.use("/api/integrations", require("./routes/integrations"));

// ==================================================
// AI CHAT — MODULAR ROUTE
// POST /api/ai/chat
// Login required
// ==================================================

app.use(
  "/api/ai",
  require("./modules/aiChat/aiChatRoutes")
);

// ==================================================
// 404 HANDLER
// ==================================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found.",
  });
});

// ==================================================
// GLOBAL ERROR HANDLER
// ==================================================

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  let status = error.status || 500;
  let message = error.message;

  if (error.code === "ER_DUP_ENTRY") {
    status = 409;
    message = "This record already exists.";
  } else if (error.type === "entity.too.large") {
    message = "The uploaded data is too large.";
  } else if (error.type === "entity.parse.failed") {
    message = "Invalid request data.";
  } else if (
    status >= 500 &&
    error.name === "Error" &&
    !error.status
  ) {
    console.error(error);

    message = [
      "ECONNREFUSED",
      "ER_ACCESS_DENIED_ERROR",
      "ER_BAD_DB_ERROR",
      "ER_NO_SUCH_TABLE",
    ].includes(error.code)
      ? "Database is not ready. Check MySQL and run: npm run setup"
      : "Something went wrong. Please try again.";
  } else if (!error.status) {
    console.error(error);
    message = "Something went wrong. Please try again.";
  }

  res.status(status).json({
    success: false,
    message,
  });
});

// ==================================================
// START SERVER
// ==================================================

app.listen(config.port, () => {
  console.log(
    `ManjalKaru Super Admin backend is running on http://localhost:${config.port}`
  );
});
