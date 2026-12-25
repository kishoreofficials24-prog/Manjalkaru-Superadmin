// MANJALKARU SUPER ADMIN BACKEND
const path = require("path");
const express = require("express");
const cors = require("cors");
const config = require("./lib/config");
const { requireLogin } = require("./middleware/auth");

const app = express();

app.disable("x-powered-by");
// Set TRUST_PROXY=1 in .env only when the server runs behind Nginx or a hosting proxy.
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY));

app.use(cors({ origin: config.corsOrigins }));
app.use("/api/settings/general/logo", express.json({ limit: "8mb" }));
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads"), { index: false }));

// OPEN ROUTES (no login)
app.get("/api/health", (req, res) => {
  res.json({ success: true, service: "ManjalKaru Super Admin", status: "online" });
});
app.use("/api/auth", require("./modules/auth/authRoutes"));

// LOGIN REQUIRED FOR EVERYTHING BELOW
app.use("/api", requireLogin);

app.use("/api/dashboard", require("./modules/dashboard/dashboardRoutes"));

// Business management
app.use("/api/organizations", require("./modules/organizations/organizationsRoutes"));
app.use("/api/projects", require("./modules/projects/projectsRoutes"));
app.use("/api/products", require("./modules/products/productsRoutes"));
app.use("/api/clients", require("./modules/clients/clientsRoutes"));
app.use("/api/sales", require("./modules/sales/salesRoutes"));
app.use("/api/leads", require("./modules/leads/leadsRoutes"));
app.use("/api/contracts", require("./modules/contracts/contractsRoutes"));

// Control center
app.use("/api/subscriptions", require("./modules/subscriptions/subscriptionsRoutes"));
app.use("/api/plans", require("./modules/plans/plansRoutes"));
app.use("/api/features", require("./modules/features/featuresRoutes"));
app.use("/api/licenses", require("./modules/licenses/licensesRoutes"));
app.use("/api/invoices", require("./modules/invoices/invoicesRoutes"));

// Team
app.use("/api/employees", require("./modules/employees/employeesRoutes"));
app.use("/api/roles", require("./modules/roles/rolesRoutes"));
app.use("/api/departments", require("./modules/departments/departmentsRoutes"));

// Operations
app.use("/api/tickets", require("./modules/tickets/ticketsRoutes"));
app.use("/api/notifications", require("./modules/notifications/notificationsRoutes"));
app.use("/api/reports", require("./modules/reports/reportsRoutes"));
app.use("/api/activity-logs", require("./modules/activityLogs/activityLogsRoutes"));

// Settings
app.use("/api/settings/general", require("./modules/generalSettings/generalSettingsRoutes"));
app.use("/api/settings/security", require("./modules/securitySettings/securitySettingsRoutes"));
app.use("/api/settings/ai", require("./modules/aiSettings/aiSettingsRoutes"));
app.use("/api/integrations", require("./modules/integrations/integrationsRoutes"));
app.use("/api/ai", require("./modules/aiChat/aiChatRoutes"));

app.use((req, res) => {
  res.status(404).json({ success: false, message: "API route not found." });
});

// All errors from every route end here.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  let status = error.status || 500;
  let message = error.message;
  if (error.code === "ER_DUP_ENTRY") {
    status = 409;
    message = "This record already exists.";
  } else if (error.type === "entity.too.large") {
    message = "The uploaded data is too large.";
  } else if (error.type === "entity.parse.failed") {
    message = "Invalid request data.";
  } else if (status >= 500 && error.name === "Error" && !error.status) {
    console.error(error);
    message = ["ECONNREFUSED", "ER_ACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR", "ER_NO_SUCH_TABLE"].includes(error.code)
      ? "Database is not ready. Check MySQL and run: npm run setup"
      : "Something went wrong. Please try again.";
  } else if (!error.status) {
    console.error(error);
    message = "Something went wrong. Please try again.";
  }
  res.status(status).json({ success: false, message });
});

app.listen(config.port, () => {
  console.log(`ManjalKaru Super Admin backend is running on http://localhost:${config.port}`);
});

