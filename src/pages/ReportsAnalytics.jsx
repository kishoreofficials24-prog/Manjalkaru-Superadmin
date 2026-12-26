
import React, { useMemo, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  Users,
  IndianRupee,
  Package,
  ShieldCheck,
  Ticket,
  Download,
  CalendarDays,
  Building2,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  FileText,
} from "lucide-react";
import "./ReportsAnalytics.css";

const monthlyData = [
  { month: "Jul", revenue: 85000, sales: 5 },
  { month: "Aug", revenue: 112000, sales: 7 },
  { month: "Sep", revenue: 98000, sales: 6 },
  { month: "Oct", revenue: 145000, sales: 9 },
  { month: "Nov", revenue: 178000, sales: 11 },
  { month: "Dec", revenue: 210000, sales: 13 },
];

const reportData = {
  clients: [
    { name: "SEYAL CHITS", product: "SEYAL Payment Verification", status: "Active", revenue: 65000 },
    { name: "ABC Finance", product: "Business Management", status: "Active", revenue: 45000 },
    { name: "XYZ Finance", product: "Business Management", status: "Inactive", revenue: 30000 },
    { name: "Natham Finance", product: "SEYAL Payment Verification", status: "Active", revenue: 70000 },
  ],
  products: [
    { name: "SEYAL Payment Verification", clients: 12, revenue: 125000, status: "Active" },
    { name: "Business Management", clients: 8, revenue: 85000, status: "Active" },
    { name: "Staff Attendance", clients: 3, revenue: 25000, status: "Development" },
  ],
  licenses: [
    { name: "Active", count: 18 },
    { name: "Expired", count: 3 },
    { name: "Suspended", count: 2 },
    { name: "Trial", count: 4 },
  ],
  tickets: [
    { name: "Open", count: 8 },
    { name: "In Progress", count: 5 },
    { name: "Waiting", count: 3 },
    { name: "Resolved", count: 24 },
  ],
  team: [
    { name: "Development", employees: 5, active: 5 },
    { name: "Design", employees: 2, active: 2 },
    { name: "Marketing", employees: 2, active: 1 },
    { name: "Human Resources", employees: 1, active: 1 },
  ],
};

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

const tabs = [
  "Overview",
  "Sales & Revenue",
  "Clients",
  "Products",
  "Licenses",
  "Support",
  "Team",
];

function ReportsAnalytics() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [period, setPeriod] = useState("6 Months");
  const [startDate, setStartDate] = useState("2026-07-01");
  const [endDate, setEndDate] = useState("2026-12-31");

  const filteredMonths = useMemo(() => {
    if (period === "All Time") return monthlyData;
    if (period === "3 Months") return monthlyData.slice(-3);
    return monthlyData;
  }, [period]);

  const totalRevenue = filteredMonths.reduce((sum, item) => sum + item.revenue, 0);
  const totalSales = filteredMonths.reduce((sum, item) => sum + item.sales, 0);
  const maxRevenue = Math.max(...filteredMonths.map((item) => item.revenue), 1);
  const maxSales = Math.max(...filteredMonths.map((item) => item.sales), 1);

  const exportCSV = (filename, rows) => {
    if (!rows.length) return;

    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(","),
      ...rows.map((row) =>
        headers.map((header) =>
          `"${String(row[header] ?? "").replace(/"/g, '""')}"`
        ).join(",")
      ),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportCurrentReport = () => {
    const exportMap = {
      Overview: [
        { metric: "Total Revenue", value: money(totalRevenue) },
        { metric: "Total Sales", value: totalSales },
        { metric: "Total Clients", value: reportData.clients.length },
        { metric: "Total Products", value: reportData.products.length },
        { metric: "Active Licenses", value: 18 },
        { metric: "Open Tickets", value: 8 },
      ],
      "Sales & Revenue": filteredMonths.map((item) => ({
        month: item.month,
        revenue: item.revenue,
        sales: item.sales,
      })),
      Clients: reportData.clients,
      Products: reportData.products,
      Licenses: reportData.licenses,
      Support: reportData.tickets,
      Team: reportData.team,
    };

    const filename = `manjalkaru-${activeTab.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-report.csv`;
    exportCSV(filename, exportMap[activeTab]);
  };

  const renderBarChart = () => (
    <div className="reports-chart">
      <div className="reports-chart-header">
        <div>
          <h3>Revenue Overview</h3>
          <p>Monthly revenue performance</p>
        </div>
        <span className="reports-chart-unit">INR</span>
      </div>

      <div className="reports-chart-area">
        <div className="reports-y-axis">
          <span>₹2.5L</span>
          <span>₹1.8L</span>
          <span>₹1.2L</span>
          <span>₹60K</span>
          <span>₹0</span>
        </div>

        <div className="reports-bars">
          {filteredMonths.map((item) => (
            <div className="reports-bar-column" key={item.month}>
              <div className="reports-bar-value">{money(item.revenue)}</div>
              <div className="reports-bar-track">
                <div
                  className="reports-bar-fill"
                  style={{ height: `${(item.revenue / maxRevenue) * 100}%` }}
                />
              </div>
              <span>{item.month}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderSalesTable = () => (
    <div className="reports-table-card">
      <div className="reports-section-heading">
        <div>
          <h3>Monthly Sales Report</h3>
          <p>Revenue and completed sales by month</p>
        </div>
        <button onClick={() => exportCSV("manjalkaru-monthly-sales.csv", filteredMonths)}>
          <Download size={15} /> Export CSV
        </button>
      </div>

      <div className="reports-table-wrap">
        <table className="reports-table">
          <thead>
            <tr><th>MONTH</th><th>SALES COUNT</th><th>REVENUE</th><th>AVERAGE SALE</th></tr>
          </thead>
          <tbody>
            {filteredMonths.map((item) => (
              <tr key={item.month}>
                <td><strong>{item.month} 2026</strong></td>
                <td>{item.sales}</td>
                <td>{money(item.revenue)}</td>
                <td>{money(item.revenue / item.sales)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td><strong>Total</strong></td>
              <td><strong>{totalSales}</strong></td>
              <td><strong>{money(totalRevenue)}</strong></td>
              <td><strong>{money(totalRevenue / Math.max(totalSales, 1))}</strong></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );

  const renderClients = () => (
    <div className="reports-table-card">
      <div className="reports-section-heading">
        <div><h3>Client Performance</h3><p>Client-wise product and revenue summary</p></div>
      </div>
      <div className="reports-table-wrap">
        <table className="reports-table">
          <thead><tr><th>CLIENT</th><th>PRODUCT</th><th>STATUS</th><th>REVENUE</th></tr></thead>
          <tbody>
            {reportData.clients.map((client) => (
              <tr key={client.name}>
                <td><strong>{client.name}</strong></td>
                <td>{client.product}</td>
                <td><span className={`reports-status ${client.status.toLowerCase()}`}>{client.status}</span></td>
                <td>{money(client.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderProducts = () => (
    <div className="reports-table-card">
      <div className="reports-section-heading">
        <div><h3>Product Performance</h3><p>Revenue contribution by product</p></div>
      </div>
      <div className="reports-table-wrap">
        <table className="reports-table">
          <thead><tr><th>PRODUCT</th><th>CLIENTS</th><th>REVENUE</th><th>STATUS</th></tr></thead>
          <tbody>
            {reportData.products.map((product) => (
              <tr key={product.name}>
                <td><strong>{product.name}</strong></td>
                <td>{product.clients}</td>
                <td>{money(product.revenue)}</td>
                <td><span className={`reports-status ${product.status.toLowerCase()}`}>{product.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderBreakdown = (items, type) => {
    const total = items.reduce((sum, item) => sum + item.count, 0);

    return (
      <div className="reports-breakdown-card">
        <div className="reports-section-heading">
          <div>
            <h3>{type} Breakdown</h3>
            <p>{total} total records</p>
          </div>
        </div>
        <div className="reports-breakdown-list">
          {items.map((item) => (
            <div className="reports-breakdown-item" key={item.name}>
              <div className="reports-breakdown-label">
                <span>{item.name}</span><strong>{item.count}</strong>
              </div>
              <div className="reports-progress-track">
                <div style={{ width: `${(item.count / Math.max(total, 1)) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderTeam = () => (
    <div className="reports-table-card">
      <div className="reports-section-heading">
        <div><h3>Department Overview</h3><p>Employee distribution and active headcount</p></div>
      </div>
      <div className="reports-table-wrap">
        <table className="reports-table">
          <thead><tr><th>DEPARTMENT</th><th>TOTAL EMPLOYEES</th><th>ACTIVE EMPLOYEES</th><th>INACTIVE</th></tr></thead>
          <tbody>
            {reportData.team.map((department) => (
              <tr key={department.name}>
                <td><strong>{department.name}</strong></td>
                <td>{department.employees}</td>
                <td>{department.active}</td>
                <td>{department.employees - department.active}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="reports-page">
      <div className="reports-heading">
        <div>
          <span className="reports-eyebrow">BUSINESS INTELLIGENCE</span>
          <h1>Reports & Analytics</h1>
          <p>Monitor business performance and operational activity across ManjalKaru.</p>
        </div>
        <button className="reports-export-btn" onClick={exportCurrentReport}>
          <Download size={17} /> Export Report
        </button>
      </div>

      <div className="reports-filter-card">
        <div className="reports-filter-title">
          <CalendarDays size={17} />
          <strong>Report Period</strong>
        </div>
        <select value={period} onChange={(event) => setPeriod(event.target.value)}>
          <option>3 Months</option>
          <option>6 Months</option>
          <option>All Time</option>
        </select>
        <div className="reports-date-field">
          <label>From</label>
          <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
        </div>
        <div className="reports-date-field">
          <label>To</label>
          <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
        </div>
      </div>

      <div className="reports-tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? "active" : ""}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Overview" && (
        <>
          <div className="reports-kpi-grid">
            <div className="reports-kpi-card">
              <div className="reports-kpi-icon gold"><IndianRupee size={19} /></div>
              <span>Total Revenue</span>
              <h2>{money(totalRevenue)}</h2>
              <small><TrendingUp size={13} /> Demo reporting data</small>
            </div>
            <div className="reports-kpi-card">
              <div className="reports-kpi-icon blue"><BarChart3 size={19} /></div>
              <span>Total Sales</span>
              <h2>{totalSales}</h2>
              <small>Across selected months</small>
            </div>
            <div className="reports-kpi-card">
              <div className="reports-kpi-icon green"><Users size={19} /></div>
              <span>Clients</span>
              <h2>{reportData.clients.length}</h2>
              <small>{reportData.clients.filter((item) => item.status === "Active").length} active clients</small>
            </div>
            <div className="reports-kpi-card">
              <div className="reports-kpi-icon purple"><Package size={19} /></div>
              <span>Products</span>
              <h2>{reportData.products.length}</h2>
              <small>Listed products</small>
            </div>
            <div className="reports-kpi-card">
              <div className="reports-kpi-icon green"><ShieldCheck size={19} /></div>
              <span>Active Licenses</span>
              <h2>18</h2>
              <small>Demo license records</small>
            </div>
            <div className="reports-kpi-card">
              <div className="reports-kpi-icon orange"><Ticket size={19} /></div>
              <span>Open Tickets</span>
              <h2>8</h2>
              <small>Awaiting resolution</small>
            </div>
          </div>

          <div className="reports-overview-grid">
            {renderBarChart()}
            {renderBreakdown(reportData.tickets, "Support Tickets")}
          </div>

          <div className="reports-overview-grid">
            {renderSalesTable()}
            {renderBreakdown(reportData.licenses, "Licenses")}
          </div>
        </>
      )}

      {activeTab === "Sales & Revenue" && (
        <>
          <div className="reports-kpi-grid reports-kpi-grid-three">
            <div className="reports-kpi-card">
              <div className="reports-kpi-icon gold"><IndianRupee size={19} /></div>
              <span>Total Revenue</span><h2>{money(totalRevenue)}</h2>
            </div>
            <div className="reports-kpi-card">
              <div className="reports-kpi-icon blue"><BarChart3 size={19} /></div>
              <span>Total Sales</span><h2>{totalSales}</h2>
            </div>
            <div className="reports-kpi-card">
              <div className="reports-kpi-icon green"><TrendingUp size={19} /></div>
              <span>Average Sale Value</span><h2>{money(totalRevenue / Math.max(totalSales, 1))}</h2>
            </div>
          </div>
          {renderBarChart()}
          {renderSalesTable()}
        </>
      )}

      {activeTab === "Clients" && renderClients()}
      {activeTab === "Products" && renderProducts()}

      {activeTab === "Licenses" && (
        <div className="reports-single-breakdown">
          {renderBreakdown(reportData.licenses, "License Status")}
        </div>
      )}

      {activeTab === "Support" && (
        <div className="reports-single-breakdown">
          {renderBreakdown(reportData.tickets, "Support Ticket Status")}
        </div>
      )}

      {activeTab === "Team" && renderTeam()}

      <div className="reports-footnote">
        <AlertTriangle size={15} />
        <span>These are sample demonstration figures. Live reports will use connected module and backend data after integration.</span>
      </div>
    </div>
  );
}

export default ReportsAnalytics;
