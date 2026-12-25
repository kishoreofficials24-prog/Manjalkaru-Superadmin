
const dashboardModel = require("./dashboardModel");

// GET /api/dashboard
async function getDashboard(req, res) {
  const counts = await dashboardModel.getDashboardCounts();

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
}

module.exports = {
  getDashboard,
};
