// REPORTS & ANALYTICS  ->  /api/reports
// Revenue = net amount of Confirmed sales, by sale date.
const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { HttpError, today, roundMoney } = require("../lib/utils");

const router = express.Router();
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Every month between two dates, including months with no sales
function monthsBetween(from, to) {
  const list = [];
  let [year, month] = from.split("-").map(Number);
  const [endYear, endMonth] = to.split("-").map(Number);
  while (year < endYear || (year === endYear && month <= endMonth)) {
    list.push({ year, month: MONTHS[month - 1], key: `${year}-${String(month).padStart(2, "0")}`, revenue: 0, sales: 0 });
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return list;
}

function countBy(rows, names) {
  return names.map((name) => ({ name, count: rows.filter((row) => row.status === name).length }));
}

// GET /api/reports?from=YYYY-MM-DD&to=YYYY-MM-DD   (both optional = all time)
router.get("/", async (req, res) => {
  let from = v.date(req.query, "from", "From date");
  const to = v.date(req.query, "to", "To date") || today();
  if (!from) {
    const [first] = await db.query("SELECT MIN(sale_date) AS first_date FROM sales WHERE sale_status = 'Confirmed'");
    from = first.first_date && first.first_date < to ? first.first_date : `${to.slice(0, 7)}-01`;
  }
  if (from > to) throw new HttpError(400, "From date cannot be later than the To date.");
  if (Number(to.slice(0, 4)) - Number(from.slice(0, 4)) > 20) {
    throw new HttpError(400, "Select a period of 20 years or less.");
  }

  const sales = await db.query(
    "SELECT client, product, sale_date, net_amount FROM sales WHERE sale_status = 'Confirmed' AND sale_date BETWEEN ? AND ?",
    [from, to]
  );
  const clients = await db.query("SELECT company_name, product, status FROM clients ORDER BY company_name");
  const products = await db.query("SELECT name, status FROM products ORDER BY name");
  const licenses = await db.query("SELECT status, expiry_date FROM licenses");
  const tickets = await db.query("SELECT status FROM tickets");
  const departments = await db.query("SELECT name FROM departments ORDER BY name");
  const employees = await db.query("SELECT department, status FROM employees");

  const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const sum = (rows) => roundMoney(rows.reduce((total, row) => total + row.net_amount, 0));

  const monthly = monthsBetween(from, to);
  const byKey = new Map(monthly.map((item) => [item.key, item]));
  for (const sale of sales) {
    const item = byKey.get(sale.sale_date.slice(0, 7));
    item.revenue = roundMoney(item.revenue + sale.net_amount);
    item.sales += 1;
  }

  // Active licenses past their expiry date are counted as Expired, same as the license page.
  const licenseRows = licenses.map((row) => ({
    status: row.status === "Active" && row.expiry_date && row.expiry_date < today() ? "Expired" : row.status,
  }));

  res.json({
    success: true,
    data: {
      from,
      to,
      monthly,
      clients: clients.map((row) => ({
        name: row.company_name,
        product: row.product || "—",
        status: row.status,
        revenue: sum(sales.filter((sale) => same(sale.client, row.company_name))),
      })),
      products: products.map((row) => ({
        name: row.name,
        clients: clients.filter((client) => same(client.product, row.name)).length,
        revenue: sum(sales.filter((sale) => same(sale.product, row.name))),
        status: row.status,
      })),
      licenses: countBy(licenseRows, ["Active", "Expired", "Suspended", "Revoked"]),
      tickets: countBy(tickets, ["Open", "In Progress", "Waiting", "Resolved", "Closed"]),
      team: departments.map((row) => {
        const members = employees.filter((employee) => same(employee.department, row.name));
        return {
          name: row.name,
          employees: members.length,
          active: members.filter((employee) => employee.status === "Active").length,
        };
      }),
    },
  });
});

module.exports = router;
