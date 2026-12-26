import React, { useMemo, useState } from "react";
import {
  Search,
  Activity,
  ShieldCheck,
  AlertTriangle,
  LogIn,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Eye,
  Download,
  X,
  Clock3,
  RefreshCw,
} from "lucide-react";
import "./ActivityLogs.css";

const actionOptions = [
  "Login",
  "Logout",
  "Create",
  "Update",
  "Delete",
  "Approve",
  "Reject",
  "Export",
];

const moduleOptions = [
  "Authentication",
  "Organizations",
  "Projects",
  "Clients",
  "Products",
  "Sales",
  "Leads",
  "Contracts",
  "Plans & Pricing",
  "Feature Control",
  "License Management",
  "Payments & Invoices",
  "Employees",
  "Roles & Permissions",
  "Departments",
  "Support & Tickets",
  "Notifications",
  "Reports & Analytics",
  "System Settings",
];

const deduplicateLogs = (items) => {
  const seen = new Set();
  return items.filter((item) => {
    const key =
      item.activityId ||
      `${item.user}-${item.action}-${item.module}-${item.date}-${item.time}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function ActivityLogs({ initialLogs = [] }) {
  const [logs] = useState(() => deduplicateLogs(initialLogs));
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("All");
  const [moduleFilter, setModuleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [roleFilter, setRoleFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);

  const roleOptions = useMemo(
    () => Array.from(new Set(logs.map((item) => item.role).filter(Boolean))),
    [logs]
  );

  const summary = useMemo(
    () => ({
      total: logs.length,
      successful: logs.filter((item) => item.status === "Success").length,
      failed: logs.filter((item) => item.status === "Failed").length,
      logins: logs.filter((item) => item.action === "Login").length,
      changes: logs.filter((item) =>
        ["Create", "Update", "Delete"].includes(item.action)
      ).length,
    }),
    [logs]
  );

  const filteredLogs = useMemo(
    () =>
      logs.filter((log) => {
        const query = search.toLowerCase();

        const matchesSearch = [
          log.activityId,
          log.user,
          log.role,
          log.action,
          log.module,
          log.description,
          log.ipAddress,
        ].some((value) => (value || "").toLowerCase().includes(query));

        const matchesAction =
          actionFilter === "All" || log.action === actionFilter;

        const matchesModule =
          moduleFilter === "All" || log.module === moduleFilter;

        const matchesStatus =
          statusFilter === "All" || log.status === statusFilter;

        const matchesRole = roleFilter === "All" || log.role === roleFilter;

        const matchesStart = !startDate || log.date >= startDate;
        const matchesEnd = !endDate || log.date <= endDate;

        return (
          matchesSearch &&
          matchesAction &&
          matchesModule &&
          matchesStatus &&
          matchesRole &&
          matchesStart &&
          matchesEnd
        );
      }),
    [
      logs,
      search,
      actionFilter,
      moduleFilter,
      statusFilter,
      roleFilter,
      startDate,
      endDate,
    ]
  );

  const resetFilters = () => {
    setSearch("");
    setActionFilter("All");
    setModuleFilter("All");
    setStatusFilter("All");
    setRoleFilter("All");
    setStartDate("");
    setEndDate("");
  };

  const exportLogs = () => {
    if (!filteredLogs.length) {
      window.alert("No activity records available to export.");
      return;
    }

    const headers = [
      "Activity ID",
      "User",
      "Role",
      "Action",
      "Module",
      "Description",
      "Date",
      "Time",
      "IP Address",
      "Status",
    ];

    const rows = filteredLogs.map((log) => [
      log.activityId,
      log.user,
      log.role,
      log.action,
      log.module,
      log.description,
      log.date,
      log.time,
      log.ipAddress,
      log.status,
    ]);

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "manjalkaru-activity-logs.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const getActionIcon = (action) => {
    switch (action) {
      case "Login":
        return <LogIn size={15} />;
      case "Logout":
        return <LogOut size={15} />;
      case "Create":
        return <Plus size={15} />;
      case "Update":
        return <Pencil size={15} />;
      case "Delete":
        return <Trash2 size={15} />;
      case "Approve":
        return <CheckCircle2 size={15} />;
      case "Reject":
        return <AlertTriangle size={15} />;
      default:
        return <Download size={15} />;
    }
  };

  return (
    <div className="activity-page">
      <div className="activity-heading">
        <div>
          <span className="activity-eyebrow">SECURITY & AUDIT CENTRE</span>
          <h1>Activity Logs</h1>
          <p>Track user actions, system events and changes across the platform.</p>
        </div>

        <button className="activity-export-btn" onClick={exportLogs}>
          <Download size={17} /> Export Logs
        </button>
      </div>

      <div className="activity-stats">
        <div className="activity-stat-card">
          <div className="activity-stat-icon neutral">
            <Activity size={20} />
          </div>
          <div>
            <span>Total Activities</span>
            <h2>{summary.total}</h2>
          </div>
        </div>

        <div className="activity-stat-card">
          <div className="activity-stat-icon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>Successful</span>
            <h2>{summary.successful}</h2>
          </div>
        </div>

        <div className="activity-stat-card">
          <div className="activity-stat-icon red">
            <AlertTriangle size={20} />
          </div>
          <div>
            <span>Failed Activities</span>
            <h2>{summary.failed}</h2>
          </div>
        </div>

        <div className="activity-stat-card">
          <div className="activity-stat-icon blue">
            <LogIn size={20} />
          </div>
          <div>
            <span>Login Events</span>
            <h2>{summary.logins}</h2>
          </div>
        </div>

        <div className="activity-stat-card">
          <div className="activity-stat-icon gold">
            <Pencil size={20} />
          </div>
          <div>
            <span>Data Changes</span>
            <h2>{summary.changes}</h2>
          </div>
        </div>
      </div>

      <div className="activity-security-note">
        <ShieldCheck size={18} />
        <div>
          <strong>Audit trail protection</strong>
          <span>
            Activity records are read-only in this interface. Actual audit
            integrity must be enforced by the backend.
          </span>
        </div>
      </div>

      <div className="activity-filter-card">
        <div className="activity-search">
          <Search size={17} />
          <input
            placeholder="Search user, activity, module or IP address..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={actionFilter}
          onChange={(event) => setActionFilter(event.target.value)}
        >
          <option value="All">All Actions</option>
          {actionOptions.map((action) => (
            <option key={action}>{action}</option>
          ))}
        </select>

        <select
          value={moduleFilter}
          onChange={(event) => setModuleFilter(event.target.value)}
        >
          <option value="All">All Modules</option>
          {moduleOptions.map((module) => (
            <option key={module}>{module}</option>
          ))}
        </select>

        <select
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
        >
          <option value="All">All Roles</option>
          {roleOptions.map((role) => (
            <option key={role}>{role}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Results</option>
          <option>Success</option>
          <option>Failed</option>
        </select>

        <button className="activity-reset-btn" onClick={resetFilters}>
          <RefreshCw size={14} /> Reset
        </button>

        <div className="activity-date-filters">
          <div>
            <label>From</label>
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>
          <div>
            <label>To</label>
            <input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="activity-table-card">
        <div className="activity-list-heading">
          <div>
            <h3>Audit History</h3>
            <p>{filteredLogs.length} records found</p>
          </div>
          <span className="activity-readonly-label">
            <ShieldCheck size={13} /> Read Only
          </span>
        </div>

        <div className="activity-table-wrap">
          <table className="activity-table">
            <thead>
              <tr>
                <th>ACTIVITY</th>
                <th>USER / ROLE</th>
                <th>MODULE</th>
                <th>DATE & TIME</th>
                <th>IP ADDRESS</th>
                <th>RESULT</th>
                <th>VIEW</th>
              </tr>
            </thead>

            <tbody>
              {filteredLogs.length ? (
                filteredLogs.map((log) => (
                  <tr key={log.activityId || log.id}>
                    <td>
                      <div className="activity-action-cell">
                        <div
                          className={`activity-action-icon ${log.action.toLowerCase()}`}
                        >
                          {getActionIcon(log.action)}
                        </div>
                        <div>
                          <strong>{log.action}</strong>
                          <span>{log.activityId}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <strong className="activity-user-name">{log.user}</strong>
                      <span className="activity-role">{log.role}</span>
                    </td>

                    <td>
                      <span className="activity-module">{log.module}</span>
                    </td>

                    <td>
                      <strong className="activity-date">
                        {formatDate(log.date)}
                      </strong>
                      <span className="activity-time">{log.time}</span>
                    </td>

                    <td className="activity-ip">{log.ipAddress}</td>

                    <td>
                      <span
                        className={`activity-result ${log.status.toLowerCase()}`}
                      >
                        {log.status === "Success" ? (
                          <CheckCircle2 size={12} />
                        ) : (
                          <AlertTriangle size={12} />
                        )}
                        {log.status}
                      </span>
                    </td>

                    <td>
                      <button
                        className="activity-view-btn"
                        title="View details"
                        onClick={() => setSelectedLog(log)}
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="activity-empty">
                    <Activity size={32} />
                    <strong>No activity records found</strong>
                    <span>Try changing your search or filters.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="activity-footer">
        <div>
          <Clock3 size={14} /> Showing {filteredLogs.length} of {logs.length}{" "}
          activity records
        </div>
        <div>
          <ShieldCheck size={14} /> Audit history
        </div>
      </div>

      {selectedLog && (
        <div
          className="activity-overlay"
          onMouseDown={() => setSelectedLog(null)}
        >
          <div
            className="activity-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="activity-modal-header">
              <div>
                <span className="activity-eyebrow">ACTIVITY DETAILS</span>
                <h2>{selectedLog.activityId}</h2>
                <p>Complete record of this platform event.</p>
              </div>
              <button onClick={() => setSelectedLog(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="activity-detail-content">
              <div className="activity-detail-action">
                <div
                  className={`activity-action-icon ${selectedLog.action.toLowerCase()}`}
                >
                  {getActionIcon(selectedLog.action)}
                </div>
                <div>
                  <strong>{selectedLog.action}</strong>
                  <span>{selectedLog.module}</span>
                </div>
                <span
                  className={`activity-result ${selectedLog.status.toLowerCase()}`}
                >
                  {selectedLog.status}
                </span>
              </div>

              <div className="activity-detail-grid">
                <div>
                  <span>Activity ID</span>
                  <strong>{selectedLog.activityId}</strong>
                </div>
                <div>
                  <span>User</span>
                  <strong>{selectedLog.user}</strong>
                </div>
                <div>
                  <span>Role</span>
                  <strong>{selectedLog.role}</strong>
                </div>
                <div>
                  <span>Module</span>
                  <strong>{selectedLog.module}</strong>
                </div>
                <div>
                  <span>Date</span>
                  <strong>{formatDate(selectedLog.date)}</strong>
                </div>
                <div>
                  <span>Time</span>
                  <strong>{selectedLog.time}</strong>
                </div>
                <div>
                  <span>IP Address</span>
                  <strong>{selectedLog.ipAddress}</strong>
                </div>
                <div>
                  <span>Result</span>
                  <strong>{selectedLog.status}</strong>
                </div>
              </div>

              <div className="activity-description">
                <h3>Activity Description</h3>
                <p>{selectedLog.description}</p>
              </div>
            </div>

            <div className="activity-modal-footer">
              <button onClick={() => setSelectedLog(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ActivityLogs;
