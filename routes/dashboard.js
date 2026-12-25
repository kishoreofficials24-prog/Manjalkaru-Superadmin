// DASHBOARD  ->  /api/dashboard
const express = require("express");
const db = require("../lib/db");

const router = express.Router();

// GET /api/dashboard - live counts for the home page
router.get("/", async (req, res) => {
  const [counts] = await db.query(
    `SELECT
      (SELECT COUNT(*) FROM organizations) AS organizations,
      (SELECT COUNT(*) FROM projects) AS projects,
      (SELECT COUNT(*) FROM products) AS products,
      (SELECT COUNT(*) FROM clients) AS clients,
      (SELECT COUNT(*) FROM subscriptions WHERE status = 'Active') AS active_subscriptions,
      (SELECT COUNT(*) FROM tickets WHERE status NOT IN ('Resolved', 'Closed')) AS open_tickets,
      (SELECT COUNT(*) FROM employees WHERE status = 'Active') AS active_employees,
      (SELECT COUNT(*) FROM leads WHERE status NOT IN ('Won', 'Lost')) AS active_leads`
  );
  res.json({
    success: true,
    data: {
      organizations: counts.organizations,
      projects: counts.projects,
      products: counts.products,
      clients: counts.clients,
      activeSubscriptions: counts.active_subscriptions,
      openTickets: counts.open_tickets,
      activeEmployees: counts.active_employees,
      activeLeads: counts.active_leads,
    },
  });
});

module.exports = router;
