
const db = require("../../lib/db");

async function getDashboardCounts() {
  const [counts] = await db.query(
    `SELECT
      (SELECT COUNT(*) FROM organizations) AS organizations,
      (SELECT COUNT(*) FROM projects) AS projects,
      (SELECT COUNT(*) FROM products) AS products,
      (SELECT COUNT(*) FROM clients) AS clients,
      (SELECT COUNT(*) FROM subscriptions
        WHERE status = 'Active') AS active_subscriptions,
      (SELECT COUNT(*) FROM tickets
        WHERE status NOT IN ('Resolved', 'Closed')) AS open_tickets,
      (SELECT COUNT(*) FROM employees
        WHERE status = 'Active') AS active_employees,
      (SELECT COUNT(*) FROM leads
        WHERE status NOT IN ('Won', 'Lost')) AS active_leads`
  );

  return counts;
}

module.exports = {
  query: (sql, params = []) => db.query(sql, params),
  transaction: (work) => db.transaction(work),
  getDashboardCounts,
};
