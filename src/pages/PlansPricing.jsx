import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  Package,
  CheckCircle2,
  Star,
  Layers3,
  ToggleLeft,
  ToggleRight,
  FolderKanban,
  ArrowLeft,
} from "lucide-react";
import "./PlansPricing.css";

const SUPER_ADMIN_ROLE = "SuperAdmin";

const emptyForm = {
  planCode: "",
  name: "",
  product: "",
  description: "",
  billingCycle: "Monthly",
  price: "",
  setupFee: "0",
  trialDays: "0",
  status: "Active",
  popular: false,
  featuresText: "",
  users: "5",
  transactions: "1000",
  storage: "5 GB",
};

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

function getPlanProjectKey(plan, projectLookup = new Map()) {
  const byId = normalizeKey(plan?.projectId);
  if (byId && projectLookup.has(byId)) {
    return projectLookup.get(byId);
  }
  const byName = normalizeKey(plan?.product);
  if (byName && projectLookup.has(byName)) {
    return projectLookup.get(byName);
  }
  return byId || byName;
}

function dedupePlans(list, projectLookup = new Map()) {
  if (!Array.isArray(list)) return [];
  const seenIds = new Set();
  const seenKeys = new Set();

  return list.filter((plan) => {
    if (!plan || plan.createdBy !== SUPER_ADMIN_ROLE) return false;

    const id = String(plan.id ?? "").trim();
    const projectKey = getPlanProjectKey(plan, projectLookup);
    const codeKey = normalizeKey(plan.planCode);
    const compositeKey = `${projectKey}::${codeKey}`;

    if (id && seenIds.has(id)) return false;
    if (codeKey && seenKeys.has(compositeKey)) return false;

    if (id) seenIds.add(id);
    if (codeKey) seenKeys.add(compositeKey);
    return true;
  });
}

function PlansPricing({
  projects = [],
  initialPlans = [],
  isSuperAdmin = true,
  onCreateProject,
}) {
  const [projectList, setProjectList] = useState(() =>
    Array.isArray(projects) ? projects : []
  );

  const activeProjects = useMemo(() => {
    const byName = new Map();

    projectList.forEach((proj) => {
      if (!proj || !proj.name) return;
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

    (Array.isArray(initialPlans) ? initialPlans : []).forEach((plan) => {
      if (!plan || plan.createdBy !== SUPER_ADMIN_ROLE) return;
      const cleanName = String(plan.product || plan.projectId || "").trim();
      if (!cleanName) return;
      const nameKey = normalizeKey(cleanName);
      if (byName.has(nameKey)) return;

      byName.set(nameKey, {
        id: String(plan.projectId ?? cleanName).trim(),
        name: cleanName,
        code: "",
      });
    });

    return [...byName.values()];
  }, [projectList, initialPlans]);

  const projectLookup = useMemo(() => {
    const map = new Map();
    activeProjects.forEach((proj) => {
      const canonical = normalizeKey(proj.id);
      map.set(normalizeKey(proj.id), canonical);
      map.set(normalizeKey(proj.name), canonical);
      if (proj.code) map.set(normalizeKey(proj.code), canonical);
    });
    return map;
  }, [activeProjects]);

  const [plans, setPlans] = useState(() =>
    dedupePlans(initialPlans, projectLookup)
  );
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState("Cards");

  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewPlan, setViewPlan] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const [showProjectModal, setShowProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectCode, setNewProjectCode] = useState("");
  const [projectError, setProjectError] = useState("");

  const cleanPlans = useMemo(
    () => dedupePlans(plans, projectLookup),
    [plans, projectLookup]
  );

  const selectedProject = useMemo(
    () => activeProjects.find((p) => p.id === selectedProjectId) || null,
    [activeProjects, selectedProjectId]
  );

  const projectPlans = useMemo(() => {
    if (!selectedProject) return [];
    const targetKey = normalizeKey(selectedProject.id);
    return cleanPlans.filter(
      (plan) => getPlanProjectKey(plan, projectLookup) === targetKey
    );
  }, [cleanPlans, selectedProject, projectLookup]);

  const stats = useMemo(
    () => ({
      total: projectPlans.length,
      active: projectPlans.filter((p) => p.status === "Active").length,
      inactive: projectPlans.filter((p) => p.status === "Inactive").length,
      popular: projectPlans.filter((p) => p.popular).length,
    }),
    [projectPlans]
  );

  const filteredPlans = useMemo(() => {
    const q = normalizeKey(search);
    return projectPlans.filter((plan) => {
      const matchesSearch =
        !q ||
        [plan.planCode, plan.name, plan.description].some((v) =>
          normalizeKey(v).includes(q)
        );
      const matchesStatus =
        statusFilter === "All" || plan.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [projectPlans, search, statusFilter]);

  const handleAddProject = (e) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    const trimmedName = newProjectName.trim();
    if (!trimmedName) {
      setProjectError("Project name is required.");
      return;
    }
    const exists = activeProjects.some(
      (p) => normalizeKey(p.name) === normalizeKey(trimmedName)
    );
    if (exists) {
      setProjectError("Project already exists.");
      return;
    }

    const created = {
      id: `proj-${Date.now()}`,
      name: trimmedName,
      code:
        newProjectCode.trim() ||
        trimmedName.slice(0, 4).toUpperCase().replace(/\s+/g, ""),
    };

    setProjectList((prev) => [...prev, created]);
    onCreateProject?.(created);
    setNewProjectName("");
    setNewProjectCode("");
    setProjectError("");
    setShowProjectModal(false);
    setSelectedProjectId(created.id);
  };

  const openAddPlanModal = () => {
    if (!isSuperAdmin || !selectedProject) return;
    setEditingId(null);
    setForm({
      ...emptyForm,
      planCode: `PLAN-${String(Date.now()).slice(-6)}`,
      product: selectedProject.name,
    });
    setError("");
    setShowPlanModal(true);
  };

  const openEditPlanModal = (plan) => {
    if (!isSuperAdmin || plan.createdBy !== SUPER_ADMIN_ROLE) return;
    setViewPlan(null);
    setEditingId(plan.id);
    setForm({
      planCode: plan.planCode || "",
      name: plan.name || "",
      product: plan.product || selectedProject?.name || "",
      description: plan.description || "",
      billingCycle: plan.billingCycle || "Monthly",
      price: plan.price || "",
      setupFee: plan.setupFee || "0",
      trialDays: plan.trialDays || "0",
      status: plan.status || "Active",
      popular: Boolean(plan.popular),
      featuresText: (plan.features || []).join("\n"),
      users: plan.limits?.users || "",
      transactions: plan.limits?.transactions || "",
      storage: plan.limits?.storage || "",
    });
    setError("");
    setShowPlanModal(true);
  };

  const closePlanModal = () => {
    setShowPlanModal(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmitPlan = (e) => {
    e.preventDefault();
    if (!isSuperAdmin || !selectedProject) {
      setError("Only SuperAdmin can create plans inside a project.");
      return;
    }

    const code = form.planCode.trim();
    const name = form.name.trim();
    if (!code || !name || form.price === "") {
      setError("Please fill all required fields.");
      return;
    }

    if (
      Number.isNaN(Number(form.price)) ||
      Number(form.price) < 0 ||
      Number(form.setupFee) < 0 ||
      Number(form.trialDays) < 0
    ) {
      setError("Price, setup fee, and trial days cannot be negative.");
      return;
    }

    const duplicateInProject = projectPlans.some(
      (p) => normalizeKey(p.planCode) === normalizeKey(code) && p.id !== editingId
    );
    if (duplicateInProject) {
      setError("Plan code already exists in this project.");
      return;
    }

    const features = [
      ...new Set(
        form.featuresText
          .split("\n")
          .map((f) => f.trim())
          .filter(Boolean)
      ),
    ];

    const payload = {
      projectId: selectedProject.id,
      product: selectedProject.name,
      planCode: code,
      name,
      description: form.description.trim(),
      billingCycle: form.billingCycle,
      price: String(Number(form.price)),
      setupFee: String(Number(form.setupFee || 0)),
      trialDays: String(Number(form.trialDays || 0)),
      status: form.status,
      popular: form.popular,
      createdBy: SUPER_ADMIN_ROLE,
      features,
      limits: {
        users: form.users.trim() || "Not specified",
        transactions: form.transactions.trim() || "Not specified",
        storage: form.storage.trim() || "Not specified",
      },
    };

    setPlans((prev) => {
      const next = editingId
        ? prev.map((p) =>
            p.id === editingId && p.createdBy === SUPER_ADMIN_ROLE
              ? { ...p, ...payload }
              : p
          )
        : [{ ...payload, id: Date.now() }, ...prev];
      return dedupePlans(next, projectLookup);
    });

    closePlanModal();
  };

  const deletePlan = (id) => {
    if (!isSuperAdmin) return;
    if (!window.confirm("Delete this plan?")) return;
    setPlans((prev) =>
      dedupePlans(
        prev.filter(
          (p) => !(p.id === id && p.createdBy === SUPER_ADMIN_ROLE)
        ),
        projectLookup
      )
    );
    if (viewPlan?.id === id) setViewPlan(null);
  };

  const toggleStatus = (id) => {
    if (!isSuperAdmin) return;
    setPlans((prev) =>
      dedupePlans(
        prev.map((p) =>
          p.id === id && p.createdBy === SUPER_ADMIN_ROLE
            ? { ...p, status: p.status === "Active" ? "Inactive" : "Active" }
            : p
        ),
        projectLookup
      )
    );
    setViewPlan((prev) =>
      prev?.id === id
        ? { ...prev, status: prev.status === "Active" ? "Inactive" : "Active" }
        : prev
    );
  };

  if (!selectedProject) {
    return (
      <div className="plans-page">
        <div className="plans-heading">
          <div>
            <span className="plans-eyebrow">SUPERADMIN · PROJECTS</span>
            <h1>Plans &amp; Pricing Projects</h1>
            <p>
              Select a project card created by SuperAdmin to view or create its
              plans.
            </p>
          </div>

          {isSuperAdmin && (
            <button
              type="button"
              className="plans-primary-btn"
              onClick={() => {
                setProjectError("");
                setShowProjectModal(true);
              }}
            >
              <Plus size={18} />
              Add Project
            </button>
          )}
        </div>

        {activeProjects.length === 0 ? (
          <div className="plans-empty">
            <FolderKanban size={35} />
            <h3>No projects created yet</h3>
            <p>Add a project to start creating separate plans inside it.</p>
          </div>
        ) : (
          <div className="plans-grid">
            {activeProjects.map((project) => {
              const targetKey = normalizeKey(project.id);
              const count = cleanPlans.filter(
                (p) => getPlanProjectKey(p, projectLookup) === targetKey
              ).length;

              return (
                <div
                  className="plan-card"
                  key={project.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("All");
                    setSelectedProjectId(project.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSearch("");
                      setStatusFilter("All");
                      setSelectedProjectId(project.id);
                    }
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <div className="plan-card-top">
                    <div>
                      <span className="plan-product-name">
                        {project.code || "PROJECT"}
                      </span>
                      <h3>{project.name}</h3>
                    </div>
                    <span className="plan-status active">{count} Plans</span>
                  </div>
                  <p className="plan-description">
                    Click to open this project and create pricing plans.
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {showProjectModal && isSuperAdmin && (
          <div
            className="plans-modal-overlay"
            onMouseDown={() => setShowProjectModal(false)}
          >
            <div
              className="plans-modal"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="plans-modal-header">
                <div>
                  <h2>Add SuperAdmin Project</h2>
                  <p>Plans created inside this project stay isolated.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProjectModal(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleAddProject}>
                <div className="plans-form-grid">
                  <label className="plans-full-width">
                    Project Name <span>*</span>
                    <input
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      placeholder="e.g. SEYAL Payment Verification"
                      required
                    />
                  </label>
                  <label className="plans-full-width">
                    Project Code
                    <input
                      value={newProjectCode}
                      onChange={(e) => setNewProjectCode(e.target.value)}
                      placeholder="e.g. SEYAL"
                    />
                  </label>
                </div>

                {projectError && (
                  <div className="plans-form-error">{projectError}</div>
                )}

                <div className="plans-modal-footer">
                  <button
                    type="button"
                    className="plans-cancel-btn"
                    onClick={() => setShowProjectModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="plans-primary-btn">
                    Save Project
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="plans-page">
      <div className="plans-heading">
        <div>
          <button
            type="button"
            className="plans-cancel-btn"
            onClick={() => setSelectedProjectId(null)}
            style={{ marginBottom: "0.75rem" }}
          >
            <ArrowLeft size={16} /> Back to Projects
          </button>
          <span className="plans-eyebrow">
            {selectedProject.name} · SUPERADMIN PLANS
          </span>
          <h1>Plans &amp; Pricing</h1>
          <p>Separate pricing plans created by SuperAdmin for this project.</p>
        </div>

        {isSuperAdmin && (
          <button
            type="button"
            className="plans-primary-btn"
            onClick={openAddPlanModal}
          >
            <Plus size={18} />
            Create New Plan
          </button>
        )}
      </div>

      <div className="plans-stats">
        <div className="plans-stat-card">
          <div className="plans-stat-icon neutral">
            <Layers3 size={20} />
          </div>
          <div>
            <span>Total Plans</span>
            <h2>{stats.total}</h2>
          </div>
        </div>
        <div className="plans-stat-card">
          <div className="plans-stat-icon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>Active Plans</span>
            <h2>{stats.active}</h2>
          </div>
        </div>
        <div className="plans-stat-card">
          <div className="plans-stat-icon red">
            <ToggleLeft size={20} />
          </div>
          <div>
            <span>Inactive Plans</span>
            <h2>{stats.inactive}</h2>
          </div>
        </div>
        <div className="plans-stat-card">
          <div className="plans-stat-icon gold">
            <Star size={20} />
          </div>
          <div>
            <span>Popular Plans</span>
            <h2>{stats.popular}</h2>
          </div>
        </div>
      </div>

      <div className="plans-toolbar">
        <div className="plans-search">
          <Search size={18} />
          <input
            placeholder="Search plan name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <div className="plans-view-toggle">
          <button
            type="button"
            className={viewMode === "Cards" ? "selected" : ""}
            onClick={() => setViewMode("Cards")}
          >
            Cards
          </button>
          <button
            type="button"
            className={viewMode === "Table" ? "selected" : ""}
            onClick={() => setViewMode("Table")}
          >
            Table
          </button>
        </div>
      </div>

      {filteredPlans.length === 0 ? (
        <div className="plans-empty">
          <Package size={35} />
          <h3>No plans created yet</h3>
          <p>Click &ldquo;Create New Plan&rdquo; above for {selectedProject.name}.</p>
        </div>
      ) : viewMode === "Cards" ? (
        <div className="plans-grid">
          {filteredPlans.map((plan) => (
            <div className="plan-card" key={plan.id}>
              {plan.popular && (
                <div className="plan-popular-label">
                  <Star size={13} fill="currentColor" /> MOST POPULAR
                </div>
              )}

              <div className="plan-card-top">
                <div>
                  <span className="plan-product-name">{plan.product}</span>
                  <h3>{plan.name}</h3>
                  <span className="plan-code">{plan.planCode}</span>
                </div>
                <span className={`plan-status ${normalizeKey(plan.status)}`}>
                  {plan.status}
                </span>
              </div>

              <p className="plan-description">
                {plan.description || "No description provided."}
              </p>

              <div className="plan-price">
                <strong>{formatCurrency(plan.price)}</strong>
                <span>
                  /{" "}
                  {plan.billingCycle === "One Time"
                    ? "one time"
                    : plan.billingCycle.toLowerCase()}
                </span>
              </div>

              <div className="plan-extra-price">
                Setup fee: {formatCurrency(plan.setupFee)}
                <span>{plan.trialDays} trial days</span>
              </div>

              <div className="plan-divider" />

              <div className="plan-limits">
                <div>
                  <span>Users</span>
                  <strong>{plan.limits?.users}</strong>
                </div>
                <div>
                  <span>Transactions</span>
                  <strong>{plan.limits?.transactions}</strong>
                </div>
                <div>
                  <span>Storage</span>
                  <strong>{plan.limits?.storage}</strong>
                </div>
              </div>

              <div className="plan-features">
                <h4>Included Features</h4>
                {plan.features?.length ? (
                  plan.features.map((feature, idx) => (
                    <div className="plan-feature" key={`${plan.id}-${idx}`}>
                      <CheckCircle2 size={15} />
                      <span>{feature}</span>
                    </div>
                  ))
                ) : (
                  <span className="plan-no-features">No features added.</span>
                )}
              </div>

              <div className="plan-card-actions">
                <button type="button" onClick={() => setViewPlan(plan)}>
                  <Eye size={15} /> View
                </button>
                {isSuperAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditPlanModal(plan)}
                    >
                      <Pencil size={15} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStatus(plan.id)}
                      title="Change plan status"
                    >
                      {plan.status === "Active" ? (
                        <ToggleRight size={17} />
                      ) : (
                        <ToggleLeft size={17} />
                      )}
                      {plan.status === "Active" ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      className="plan-delete-btn"
                      onClick={() => deletePlan(plan.id)}
                      title="Delete plan"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="plans-table-card">
          <div className="plans-table-wrap">
            <table className="plans-table">
              <thead>
                <tr>
                  <th>PLAN</th>
                  <th>PRICE</th>
                  <th>BILLING</th>
                  <th>TRIAL</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredPlans.map((plan) => (
                  <tr key={plan.id}>
                    <td>
                      <strong>{plan.name}</strong>
                      <span>{plan.planCode}</span>
                    </td>
                    <td>{formatCurrency(plan.price)}</td>
                    <td>{plan.billingCycle}</td>
                    <td>{plan.trialDays} days</td>
                    <td>
                      <span className={`plan-status ${normalizeKey(plan.status)}`}>
                        {plan.status}
                      </span>
                    </td>
                    <td>
                      <div className="plan-table-actions">
                        <button
                          type="button"
                          title="View"
                          onClick={() => setViewPlan(plan)}
                        >
                          <Eye size={16} />
                        </button>
                        {isSuperAdmin && (
                          <>
                            <button
                              type="button"
                              title="Edit"
                              onClick={() => openEditPlanModal(plan)}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              title="Delete"
                              onClick={() => deletePlan(plan.id)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showPlanModal && isSuperAdmin && (
        <div className="plans-modal-overlay" onMouseDown={closePlanModal}>
          <div
            className="plans-modal"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="plans-modal-header">
              <div>
                <h2>{editingId ? "Edit Pricing Plan" : "Create Pricing Plan"}</h2>
                <p>Project: {selectedProject.name}</p>
              </div>
              <button type="button" onClick={closePlanModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitPlan}>
              <div className="plans-form-section">
                <h3>Plan Information</h3>
                <div className="plans-form-grid">
                  <label>
                    Plan Code <span>*</span>
                    <input
                      name="planCode"
                      value={form.planCode}
                      onChange={handleChange}
                      required
                    />
                  </label>
                  <label>
                    Plan Name <span>*</span>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                    />
                  </label>
                  <label className="plans-full-width">
                    Project
                    <input value={selectedProject.name} disabled />
                  </label>
                  <label className="plans-full-width">
                    Description
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      rows="2"
                    />
                  </label>
                </div>
              </div>

              <div className="plans-form-section">
                <h3>Pricing &amp; Billing</h3>
                <div className="plans-form-grid">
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
                    Plan Price (₹) <span>*</span>
                    <input
                      type="number"
                      min="0"
                      name="price"
                      value={form.price}
                      onChange={handleChange}
                      required
                    />
                  </label>
                  <label>
                    Setup Fee (₹)
                    <input
                      type="number"
                      min="0"
                      name="setupFee"
                      value={form.setupFee}
                      onChange={handleChange}
                    />
                  </label>
                  <label>
                    Free Trial (Days)
                    <input
                      type="number"
                      min="0"
                      name="trialDays"
                      value={form.trialDays}
                      onChange={handleChange}
                    />
                  </label>
                </div>
              </div>

              <div className="plans-form-section">
                <h3>Usage Limits</h3>
                <div className="plans-form-grid">
                  <label>
                    Maximum Users
                    <input
                      name="users"
                      value={form.users}
                      onChange={handleChange}
                    />
                  </label>
                  <label>
                    Transactions
                    <input
                      name="transactions"
                      value={form.transactions}
                      onChange={handleChange}
                    />
                  </label>
                  <label>
                    Storage
                    <input
                      name="storage"
                      value={form.storage}
                      onChange={handleChange}
                    />
                  </label>
                  <label>
                    Plan Status
                    <select
                      name="status"
                      value={form.status}
                      onChange={handleChange}
                    >
                      <option>Active</option>
                      <option>Inactive</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="plans-form-section">
                <h3>Features</h3>
                <label className="plans-feature-input">
                  Included Features
                  <textarea
                    name="featuresText"
                    value={form.featuresText}
                    onChange={handleChange}
                    rows="5"
                  />
                  <small>Enter each feature on a separate line.</small>
                </label>

                <label className="plans-popular-checkbox">
                  <input
                    type="checkbox"
                    name="popular"
                    checked={form.popular}
                    onChange={handleChange}
                  />
                  <span>Mark this as a popular / recommended plan</span>
                </label>
              </div>

              {error && <div className="plans-form-error">{error}</div>}

              <div className="plans-modal-footer">
                <button
                  type="button"
                  className="plans-cancel-btn"
                  onClick={closePlanModal}
                >
                  Cancel
                </button>
                <button type="submit" className="plans-primary-btn">
                  {editingId ? "Save Changes" : "Create Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewPlan && (
        <div
          className="plans-modal-overlay"
          onMouseDown={() => setViewPlan(null)}
        >
          <div
            className="plans-modal plans-detail-modal"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="plans-modal-header">
              <div>
                <span className="plans-eyebrow">PRICING PLAN DETAILS</span>
                <h2>{viewPlan.name}</h2>
                <p>
                  {viewPlan.planCode} · {viewPlan.product} · {viewPlan.createdBy}
                </p>
              </div>
              <button type="button" onClick={() => setViewPlan(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="plans-detail-content">
              <div className="plans-detail-price">
                <span>Plan Price</span>
                <strong>{formatCurrency(viewPlan.price)}</strong>
                <small>{viewPlan.billingCycle}</small>
              </div>

              <div className="plans-detail-grid">
                <div>
                  <span>Setup Fee</span>
                  <strong>{formatCurrency(viewPlan.setupFee)}</strong>
                </div>
                <div>
                  <span>Free Trial</span>
                  <strong>{viewPlan.trialDays} days</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>{viewPlan.status}</strong>
                </div>
                <div>
                  <span>Popular Plan</span>
                  <strong>{viewPlan.popular ? "Yes" : "No"}</strong>
                </div>
                <div>
                  <span>Maximum Users</span>
                  <strong>{viewPlan.limits?.users}</strong>
                </div>
                <div>
                  <span>Transactions</span>
                  <strong>{viewPlan.limits?.transactions}</strong>
                </div>
                <div>
                  <span>Storage</span>
                  <strong>{viewPlan.limits?.storage}</strong>
                </div>
              </div>

              <div className="plans-detail-features">
                <h3>Included Features</h3>
                {viewPlan.features?.length ? (
                  viewPlan.features.map((feature, idx) => (
                    <div key={`${viewPlan.id}-${idx}`}>
                      <CheckCircle2 size={16} /> {feature}
                    </div>
                  ))
                ) : (
                  <p>No features have been added.</p>
                )}
              </div>

              <p className="plans-detail-description">
                {viewPlan.description || "No description provided."}
              </p>
            </div>

            <div className="plans-modal-footer">
              {isSuperAdmin && (
                <>
                  <button
                    type="button"
                    className="plans-cancel-btn"
                    onClick={() => toggleStatus(viewPlan.id)}
                  >
                    {viewPlan.status === "Active"
                      ? "Disable Plan"
                      : "Enable Plan"}
                  </button>
                  <button
                    type="button"
                    className="plans-primary-btn"
                    onClick={() => openEditPlanModal(viewPlan)}
                  >
                    <Pencil size={15} /> Edit Plan
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PlansPricing;
