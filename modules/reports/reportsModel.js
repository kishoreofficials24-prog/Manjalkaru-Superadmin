
const db = require("../../lib/db");

module.exports = {
  async getFirstConfirmedSaleDate() {
    const [rows] = await db.query(
      "SELECT MIN(sale_date) AS first_date FROM sales WHERE sale_status = 'Confirmed'"
    );

    return rows[0]?.first_date || null;
  },

  getConfirmedSales(from, to) {
    return db.query(
      `SELECT client, product, sale_date, net_amount
       FROM sales
       WHERE sale_status = 'Confirmed'
       AND sale_date BETWEEN ? AND ?`,
      [from, to]
    );
  },

  getClients() {
    return db.query(
      "SELECT company_name, product, status FROM clients ORDER BY company_name"
    );
  },

  getProducts() {
    return db.query(
      "SELECT name, status FROM products ORDER BY name"
    );
  },

  getLicenses() {
    return db.query(
      "SELECT status, expiry_date FROM licenses"
    );
  },

  getTickets() {
    return db.query(
      "SELECT status FROM tickets"
    );
  },

  getDepartments() {
    return db.query(
      "SELECT name FROM departments ORDER BY name"
    );
  },

  getEmployees() {
    return db.query(
      "SELECT department, status FROM employees"
    );
  },
};
