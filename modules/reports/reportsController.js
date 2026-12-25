
const reportsModel = require("./reportsModel");
const v = require("../../lib/validate");
const { HttpError, today, roundMoney } = require("../../lib/utils");

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// Every month between two dates, including months with no sales.
function monthsBetween(from, to) {
  const list = [];

  let [year, month] = from.split("-").map(Number);
  const [endYear, endMonth] = to.split("-").map(Number);

  while (
    year < endYear ||
    (year === endYear && month <= endMonth)
  ) {
    list.push({
      year,
      month: MONTHS[month - 1],
      key: `${year}-${String(month).padStart(2, "0")}`,
      revenue: 0,
      sales: 0,
    });

    month += 1;

    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return list;
}

function countBy(rows, names) {
  return names.map((name) => ({
    name,
    count: rows.filter((row) => row.status === name).length,
  }));
}

function same(a, b) {
  return String(a ?? "").trim().toLowerCase() ===
    String(b ?? "").trim().toLowerCase();
}

function sumRevenue(rows) {
  return roundMoney(
    rows.reduce(
      (total, row) => total + Number(row.net_amount || 0),
      0
    )
  );
}

const getReports = asyncHandler(async (req, res) => {
  let from = v.date(req.query, "from", "From date");
  const to = v.date(req.query, "to", "To date") || today();

  if (!from) {
    const firstDate = await reportsModel.getFirstConfirmedSaleDate();

    from = firstDate && firstDate < to
      ? String(firstDate).slice(0, 10)
      : `${to.slice(0, 7)}-01`;
  }

  if (from > to) {
    throw new HttpError(
      400,
      "From date cannot be later than the To date."
    );
  }

  if (
    Number(to.slice(0, 4)) -
    Number(from.slice(0, 4)) > 20
  ) {
    throw new HttpError(
      400,
      "Select a period of 20 years or less."
    );
  }

  const [
    sales,
    clients,
    products,
    licenses,
    tickets,
    departments,
    employees,
  ] = await Promise.all([
    reportsModel.getConfirmedSales(from, to),
    reportsModel.getClients(),
    reportsModel.getProducts(),
    reportsModel.getLicenses(),
    reportsModel.getTickets(),
    reportsModel.getDepartments(),
    reportsModel.getEmployees(),
  ]);

  const monthly = monthsBetween(from, to);
  const byKey = new Map(
    monthly.map((item) => [item.key, item])
  );

  for (const sale of sales) {
    const saleDate = String(sale.sale_date).slice(0, 10);
    const item = byKey.get(saleDate.slice(0, 7));

    if (item) {
      item.revenue = roundMoney(
        item.revenue + Number(sale.net_amount || 0)
      );
      item.sales += 1;
    }
  }

  // Active licenses past expiry are counted as Expired.
  const currentDate = today();

  const licenseRows = licenses.map((row) => ({
    status:
      row.status === "Active" &&
      row.expiry_date &&
      String(row.expiry_date).slice(0, 10) < currentDate
        ? "Expired"
        : row.status,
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
        revenue: sumRevenue(
          sales.filter((sale) =>
            same(sale.client, row.company_name)
          )
        ),
      })),

      products: products.map((row) => ({
        name: row.name,
        clients: clients.filter((client) =>
          same(client.product, row.name)
        ).length,
        revenue: sumRevenue(
          sales.filter((sale) =>
            same(sale.product, row.name)
          )
        ),
        status: row.status,
      })),

      licenses: countBy(
        licenseRows,
        ["Active", "Expired", "Suspended", "Revoked"]
      ),

      tickets: countBy(
        tickets,
        ["Open", "In Progress", "Waiting", "Resolved", "Closed"]
      ),

      team: departments.map((row) => {
        const members = employees.filter((employee) =>
          same(employee.department, row.name)
        );

        return {
          name: row.name,
          employees: members.length,
          active: members.filter(
            (employee) => employee.status === "Active"
          ).length,
        };
      }),
    },
  });
});

module.exports = {
  getReports,
  asyncHandler,
};
