import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  CreditCard,
  Users,
  CheckCircle2,
  Clock3,
  AlertCircle,
  PauseCircle,
  PlayCircle,
  FolderKanban,
  ArrowLeft,
} from "lucide-react";
import "./Subscriptions.css";

const SUPER_ADMIN_ROLE = "SuperAdmin";

const emptyForm = {
  subscriptionId: "",
  client: "",
  product: "",
  plan: "",
  billingCycle: "Monthly",
  amount: "",
  startDate: "",
  endDate: "",
  renewalDate: "",
  paymentStatus: "Pending",
  status: "Trial",
  notes: "",
};

const statusOptions = [
  "Trial",
  "Active",
  "Past Due",
  "Paused",
  "Cancelled",
  "Expired",
];

function normalizeKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function formatCurrency(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getDaysRemaining(date) {
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${date}T00:00:00`);
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}

function getSubProjectKey(item, projectLookup) {
  const byId = normalizeKey(item?.projectId);
  if (byId && projectLookup.has(byId)) return projectLookup.get(byId);
  const byProduct = normalizeKey(item?.product);
  if (byProduct && projectLookup.has(byProduct)) return projectLookup.get(byProduct);
  return "";
}

function dedupeSubscriptions(list, projectLookup) {
  if (!Array.isArray(list)) return [];
  const seenIds = new Set();
  const seenSubKeys = new Set();

  return list.filter((item) => {
    if (!item) return false;
    const projectKey = getSubProjectKey(item, projectLookup);
    if (!projectKey) return false;

    const id = String(item.id ?? "").trim();
    const subCode = normalizeKey(item.subscriptionId);
    const clientKey = normalizeKey(item.client);
    const compositeKey = `${projectKey}::${subCode || clientKey}`;

    if (id && seenIds.has(id)) return false;
    if (compositeKey && seenSubKeys.has(compositeKey)) return false;

    if (id) seenIds.add(id);
    if (compositeKey) seenSubKeys.add(compositeKey);
    return true;
  });
}

function Subscriptions({
  projects = [],
  initialSubscriptions = [],
  isSuperAdmin = true,
}) {
  const superAdminProjects = useMemo(() => {
    const list = Array.isArray(projects) ? projects : [];
    const byName = new Map();

    list.forEach((proj) => {
      if (!proj || !proj.name) return;
      if (proj.createdBy && proj.createdBy !== SUPER_ADMIN_ROLE) return;

      const cleanName = String(proj.name).trim();
      const nameKey = normalizeKey(cleanName);
      if (byName.has(nameKey)) return;

      const id = String(proj.id ?? proj.code ?? cleanName).trim();
      byName.set(nameKey, {
        id,
        name: cleanName,
        code: String(proj.code || "").trim(),
      });
    });

    return [...byName.values()];
  }, [projects]);

  const projectLookup = useMemo(() => {
    const map = new Map();
    superAdminProjects.forEach((proj) => {
      const canonical = normalizeKey(proj.id);
      map.set(normalizeKey(proj.id), canonical);
      map.set(normalizeKey(proj.name), canonical);
      if (proj.code) map.set(normalizeKey(proj.code), canonical);
    });
    return map;
  }, [superAdminProjects]);

  const [subscriptions, setSubscriptions] = useState(() =>
    dedupeSubscriptions(initialSubscriptions, projectLookup)
  );
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [viewSubscription, setViewSubscription] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const cleanSubscriptions = useMemo(
    () => dedupeSubscriptions(subscriptions, projectLookup),
    [subscriptions, projectLookup]
  );

  const selectedProject = useMemo(
    () =>
      superAdminProjects.find((p) => p.id === selectedProjectId) || null,
    [superAdminProjects, selectedProjectId]
  );

  const projectSubscriptions = useMemo(() => {
    if (!selectedProject) return [];
    const targetKey = normalizeKey(selectedProject.id);
    return cleanSubscriptions.filter(
      (item) => getSubProjectKey(item, projectLookup) === targetKey
    );
  }, [cleanSubscriptions, selectedProject, projectLookup]);

  const stats = useMemo(() => {
    const active = projectSubscriptions.filter(
      (item) => item.status === "Active"
    );
    const trial = projectSubscriptions.filter(
      (item) => item.status === "Trial"
    );
    const pastDue = projectSubscriptions.filter(
      (item) => item.status === "Past Due"
    );
    const recurring = active.reduce((total, item) => {
      const amount = Number(item.amount) || 0;
      if (item.billingCycle === "Monthly") return total + amount;
      if (item.billingCycle === "Quarterly") return total + amount / 3;
      if (item.billingCycle === "Yearly") return total + amount / 12;
      return total;
    }, 0);

    return {
      total: projectSubscriptions.length,
      active: active.length,
      trial: trial.length,
      pastDue: pastDue.length,
      monthlyRecurring: recurring,
    };
  }, [projectSubscriptions]);

  const filteredSubscriptions = useMemo(() => {
    const searchText = normalizeKey(search);
    return projectSubscriptions.filter((item) => {
      const matchesSearch =
        !searchText ||
        [item.subscriptionId, item.client, item.product, item.plan].some(
          (value) => normalizeKey(value).includes(searchText)
        );

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      const matchesPayment =
        paymentFilter === "All" || item.paymentStatus === paymentFilter;

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [projectSubscriptions, search, statusFilter, paymentFilter]);

  const openAddModal = () => {
    if (!selectedProject) return;
    setEditingId(null);
    setForm({
      ...emptyForm,
      subscriptionId: `SUB-${String(Date.now()).slice(-6)}`,
      product: selectedProject.name,
    });
    setError("");
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setViewSubscription(null);
    setEditingId(item.id);
    setForm({
      subscriptionId: item.subscriptionId || "",
      client: item.client || "",
      product: item.product || selectedProject?.name || "",
      plan: item.plan || "",
      billingCycle: item.billingCycle || "Monthly",
      amount: item.amount || "",
      startDate: item.startDate || "",
      endDate: item.endDate || "",
      renewalDate: item.renewalDate || "",
      paymentStatus: item.paymentStatus || "Pending",
      status: item.status || "Trial",
      notes: item.notes || "",
    });
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!selectedProject) return;

    if (
      !form.client.trim() ||
      !form.plan.trim() ||
      !form.amount ||
      !form.startDate ||
      !form.endDate
    ) {
      setError("Please fill all required fields.");
      return;
    }

    if (Number(form.amount) < 0) {
      setError("Subscription amount cannot be negative.");
      return;
    }

    if (form.endDate < form.startDate) {
      setError("End date cannot be earlier than start date.");
      return;
    }

    if (form.renewalDate && form.renewalDate < form.startDate) {
      setError("Renewal date cannot be earlier than start date.");
      return;
    }

    const codeKey = normalizeKey(form.subscriptionId);
    const duplicateId = projectSubscriptions.some(
      (item) =>
        normalizeKey(item.subscriptionId) === codeKey && item.id !== editingId
    );

    if (duplicateId) {
      setError("This subscription ID already exists in this project.");
      return;
    }

    const subscriptionData = {
      ...form,
      projectId: selectedProject.id,
      product: selectedProject.name,
      subscriptionId: form.subscriptionId.trim(),
      client: form.client.trim(),
      plan: form.plan.trim(),
      amount: String(Number(form.amount)),
      createdBy: SUPER_ADMIN_ROLE,
      notes: form.notes.trim(),
    };

    setSubscriptions((previous) => {
      const next = editingId
        ? previous.map((item) =>
            item.id === editingId ? { ...item, ...subscriptionData } : item
          )
        : [{ ...subscriptionData, id: Date.now() }, ...previous];
      return dedupeSubscriptions(next, projectLookup);
    });

    closeModal();
  };

  const deleteSubscription = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this subscription?"
    );
    if (!confirmed) return;

    setSubscriptions((previous) =>
      dedupeSubscriptions(
        previous.filter((item) => item.id !== id),
        projectLookup
      )
    );
    if (viewSubscription?.id === id) setViewSubscription(null);
  };

  const updateStatus = (id, status) => {
    setSubscriptions((previous) =>
      dedupeSubscriptions(
        previous.map((item) => (item.id === id ? { ...item, status } : item)),
        projectLookup
      )
    );

    setViewSubscription((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );
  };

  const updatePaymentStatus = (id, paymentStatus) => {
    setSubscriptions((previous) =>
      dedupeSubscriptions(
        previous.map((item) =>
          item.id === id ? { ...item, paymentStatus } : item
        ),
        projectLookup
      )
    );

    setViewSubscription((previous) =>
      previous?.id === id ? { ...previous, paymentStatus } : previous
    );
  };

  const statusClass = (status) => normalizeKey(status).replace(/\s+/g, "-");

  if (!selectedProject) {
    return (
      <div className="subscriptions-page">
        <div className="subscriptions-heading">
          <div>
            <span className="subscriptions-eyebrow">
              SUPERADMIN · PROJECTS
            </span>
            <h1>Subscriptions</h1>
            <p>
              Select a SuperAdmin project card to view clients subscribed to it.
            </p>
          </div>
        </div>

        {superAdminProjects.length === 0 ? (
          <div className="subscriptions-table-card">
            <div className="subscription-empty" style={{ padding: "48px 24px" }}>
              <FolderKanban size={34} />
              <strong>No SuperAdmin projects found</strong>
              <span>Create projects in SuperAdmin first.</span>
            </div>
          </div>
        ) : (
          <div className="subscriptions-grid">
            {superAdminProjects.map((project) => {
              const targetKey = normalizeKey(project.id);
              const subsForProject = cleanSubscriptions.filter(
                (item) => getSubProjectKey(item, projectLookup) === targetKey
              );
              const activeCount = subsForProject.filter(
                (item) => item.status === "Active"
              ).length;

              return (
                <div
                  className="subscription-project-card"
                  key={project.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("All");
                    setPaymentFilter("All");
                    setSelectedProjectId(project.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSearch("");
                      setStatusFilter("All");
                      setPaymentFilter("All");
                      setSelectedProjectId(project.id);
                    }
                  }}
                >
                  <div className="subscription-project-top">
                    <div>
                      <span>{project.code || "PROJECT"}</span>
                      <h3>{project.name}</h3>
                    </div>
                    <span className="subscription-badge status-active">
                      {subsForProject.length} Clients
                    </span>
                  </div>

                  <p>
                    {activeCount} active · Click to manage client subscriptions.
                  </p>

                  {subsForProject.length > 0 && (
                    <div className="subscription-project-clients">
                      {subsForProject.slice(0, 3).map((sub) => (
                        <span key={sub.id}>
                          {sub.client} · {sub.plan}
                        </span>
                      ))}
                      {subsForProject.length > 3 && (
                        <span>+{subsForProject.length - 3} more</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="subscriptions-page">
      <div className="subscriptions-heading">
        <div>
          <button
            type="button"
            className="subscription-cancel-btn"
            onClick={() => setSelectedProjectId(null)}
            style={{ marginBottom: "10px" }}
          >
            <ArrowLeft size={16} /> Back to Projects
          </button>
          <span className="subscriptions-eyebrow">
            {selectedProject.name} · SUBSCRIPTIONS
          </span>
          <h1>Subscriptions</h1>
          <p>Clients subscribed to {selectedProject.name} and their renewals.</p>
        </div>

        {isSuperAdmin && (
          <button
            type="button"
            className="subscription-primary-btn"
            onClick={openAddModal}
          >
            <Plus size={18} />
            Add Subscription
          </button>
        )}
      </div>

      <div className="subscription-stats">
        <div className="subscription-stat-card">
          <div className="subscription-stat-icon neutral">
            <Users size={20} />
          </div>
          <div>
            <span>Total Subscriptions</span>
            <h2>{stats.total}</h2>
          </div>
        </div>

        <div className="subscription-stat-card">
          <div className="subscription-stat-icon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>Active Subscriptions</span>
            <h2>{stats.active}</h2>
          </div>
        </div>

        <div className="subscription-stat-card">
          <div className="subscription-stat-icon blue">
            <Clock3 size={20} />
          </div>
          <div>
            <span>Trial Subscriptions</span>
            <h2>{stats.trial}</h2>
          </div>
        </div>

        <div className="subscription-stat-card">
          <div className="subscription-stat-icon red">
            <AlertCircle size={20} />
          </div>
          <div>
            <span>Past Due</span>
            <h2>{stats.pastDue}</h2>
          </div>
        </div>

        <div className="subscription-stat-card">
          <div className="subscription-stat-icon gold">
            <RefreshCw size={20} />
          </div>
          <div>
            <span>Estimated MRR</span>
            <h2>{formatCurrency(stats.monthlyRecurring)}</h2>
          </div>
        </div>
      </div>

      <div className="subscriptions-toolbar">
        <div className="subscription-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by client, plan or subscription ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          {statusOptions.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          value={paymentFilter}
          onChange={(event) => setPaymentFilter(event.target.value)}
        >
          <option value="All">All Payments</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
        </select>
      </div>

      <div className="subscriptions-table-card">
        <div className="subscriptions-table-header">
          <div>
            <h3>Subscribed Clients</h3>
            <p>{filteredSubscriptions.length} records found</p>
          </div>
        </div>

        <div className="subscriptions-table-wrap">
          <table className="subscriptions-table">
            <thead>
              <tr>
                <th>SUBSCRIPTION</th>
                <th>CLIENT</th>
                <th>PLAN</th>
                <th>BILLING</th>
                <th>AMOUNT</th>
                <th>RENEWAL DATE</th>
                <th>PAYMENT</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredSubscriptions.length > 0 ? (
                filteredSubscriptions.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong className="subscription-id">
                        {item.subscriptionId}
                      </strong>
                    </td>
                    <td>
                      <strong>{item.client}</strong>
                    </td>
                    <td>{item.plan}</td>
                    <td>{item.billingCycle}</td>
                    <td className="subscription-amount">
                      {formatCurrency(item.amount)}
                    </td>
                    <td>{formatDate(item.renewalDate || item.endDate)}</td>
                    <td>
                      <span
                        className={`subscription-badge payment-${statusClass(
                          item.paymentStatus
                        )}`}
                      >
                        {item.paymentStatus}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`subscription-badge status-${statusClass(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div className="subscription-actions">
                        <button
                          type="button"
                          title="View"
                          onClick={() => setViewSubscription(item)}
                        >
                          <Eye size={16} />
                        </button>
                        {isSuperAdmin && (
                          <>
                            <button
                              type="button"
                              title="Edit"
                              onClick={() => openEditModal(item)}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              title="Delete"
                              className="delete-action"
                              onClick={() => deleteSubscription(item.id)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="subscription-empty">
                    <CreditCard size={30} />
                    <strong>No client subscriptions yet</strong>
                    <span>
                      Add a client subscription for {selectedProject.name}.
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && isSuperAdmin && (
        <div className="subscription-modal-overlay" onMouseDown={closeModal}>
          <div
            className="subscription-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="subscription-modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Subscription" : "Add Subscription"}
                </h2>
                <p>Project: {selectedProject.name}</p>
              </div>
              <button type="button" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="subscription-form-grid">
                <label>
                  Subscription ID
                  <input
                    name="subscriptionId"
                    value={form.subscriptionId}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Client / Company <span>*</span>
                  <input
                    name="client"
                    value={form.client}
                    onChange={handleChange}
                    placeholder="Enter client company"
                    required
                  />
                </label>

                <label>
                  Project
                  <input value={selectedProject.name} disabled />
                </label>

                <label>
                  Plan <span>*</span>
                  <input
                    name="plan"
                    value={form.plan}
                    onChange={handleChange}
                    placeholder="e.g. Basic, Professional"
                    required
                  />
                </label>

                <label>
                  Billing Cycle
                  <select
                    name="billingCycle"
                    value={form.billingCycle}
                    onChange={handleChange}
                  >
                    <option>Monthly</option>
                    <option>Quarterly</option>
                    <option>Yearly</option>
                    <option>One Time</option>
                  </select>
                </label>

                <label>
                  Subscription Amount (₹) <span>*</span>
                  <input
                    type="number"
                    min="0"
                    name="amount"
                    value={form.amount}
                    onChange={handleChange}
                    placeholder="Enter amount"
                    required
                  />
                </label>

                <label>
                  Start Date <span>*</span>
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  End Date <span>*</span>
                  <input
                    type="date"
                    name="endDate"
                    value={form.endDate}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Renewal Date
                  <input
                    type="date"
                    name="renewalDate"
                    value={form.renewalDate}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Subscription Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {statusOptions.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Payment Status
                  <select
                    name="paymentStatus"
                    value={form.paymentStatus}
                    onChange={handleChange}
                  >
                    <option>Paid</option>
                    <option>Pending</option>
                    <option>Failed</option>
                  </select>
                </label>

                <label className="subscription-full-width">
                  Notes
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    placeholder="Additional subscription details..."
                    rows="3"
                  />
                </label>
              </div>

              {error && <div className="subscription-form-error">{error}</div>}

              <div className="subscription-modal-footer">
                <button
                  type="button"
                  className="subscription-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="subscription-primary-btn">
                  {editingId ? "Save Changes" : "Create Subscription"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewSubscription && (
        <div
          className="subscription-modal-overlay"
          onMouseDown={() => setViewSubscription(null)}
        >
          <div
            className="subscription-modal subscription-detail-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="subscription-modal-header">
              <div>
                <span className="subscriptions-eyebrow">
                  SUBSCRIPTION DETAILS
                </span>
                <h2>{viewSubscription.subscriptionId}</h2>
                <p>{viewSubscription.client}</p>
              </div>
              <button type="button" onClick={() => setViewSubscription(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="subscription-detail-grid">
              <div>
                <span>Project</span>
                <strong>{viewSubscription.product}</strong>
              </div>
              <div>
                <span>Plan</span>
                <strong>{viewSubscription.plan}</strong>
              </div>
              <div>
                <span>Billing Cycle</span>
                <strong>{viewSubscription.billingCycle}</strong>
              </div>
              <div>
                <span>Subscription Amount</span>
                <strong>{formatCurrency(viewSubscription.amount)}</strong>
              </div>
              <div>
                <span>Start Date</span>
                <strong>{formatDate(viewSubscription.startDate)}</strong>
              </div>
              <div>
                <span>End Date</span>
                <strong>{formatDate(viewSubscription.endDate)}</strong>
              </div>
              <div>
                <span>Renewal Date</span>
                <strong>{formatDate(viewSubscription.renewalDate)}</strong>
              </div>
              <div>
                <span>Days until renewal / end</span>
                <strong>
                  {getDaysRemaining(
                    viewSubscription.renewalDate || viewSubscription.endDate
                  ) === null
                    ? "—"
                    : `${getDaysRemaining(
                        viewSubscription.renewalDate || viewSubscription.endDate
                      )} days`}
                </strong>
              </div>
              <div>
                <span>Payment Status</span>
                <select
                  value={viewSubscription.paymentStatus}
                  onChange={(event) =>
                    updatePaymentStatus(viewSubscription.id, event.target.value)
                  }
                >
                  <option>Paid</option>
                  <option>Pending</option>
                  <option>Failed</option>
                </select>
              </div>
              <div>
                <span>Subscription Status</span>
                <select
                  value={viewSubscription.status}
                  onChange={(event) =>
                    updateStatus(viewSubscription.id, event.target.value)
                  }
                >
                  {statusOptions.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="subscription-detail-notes">
                <span>Notes</span>
                <strong>
                  {viewSubscription.notes || "No additional notes"}
                </strong>
              </div>
            </div>

            {isSuperAdmin && (
              <div className="subscription-detail-actions">
                {viewSubscription.status === "Paused" ? (
                  <button
                    type="button"
                    className="subscription-primary-btn"
                    onClick={() => updateStatus(viewSubscription.id, "Active")}
                  >
                    <PlayCircle size={17} /> Resume Subscription
                  </button>
                ) : viewSubscription.status === "Active" ? (
                  <button
                    type="button"
                    className="subscription-cancel-btn"
                    onClick={() => updateStatus(viewSubscription.id, "Paused")}
                  >
                    <PauseCircle size={17} /> Pause Subscription
                  </button>
                ) : null}
                <button
                  type="button"
                  className="subscription-cancel-btn"
                  onClick={() => openEditModal(viewSubscription)}
                >
                  <Pencil size={16} /> Edit Details
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Subscriptions;
