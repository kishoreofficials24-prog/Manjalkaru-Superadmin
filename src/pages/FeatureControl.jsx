import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  X,
  Pencil,
  Trash2,
  Eye,
  ShieldCheck,
  Layers3,
  Building2,
  CheckCircle2,
  Power,
  Settings2,
  FolderKanban,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import "./FeatureControl.css";

const STORAGE_KEY = "superadmin_feature_control_v1";
const DEFAULT_PLANS = ["Basic", "Pro", "Ultimate"];

const CATEGORIES = [
  "Sidebar",
  "General",
  "Payments",
  "Verification",
  "Reports",
  "Administration",
  "AI Tools",
  "Security",
];

const STEPS = [
  { id: 1, key: "projects", label: "1. Projects", icon: FolderKanban },
  { id: 2, key: "features", label: "2. Sidebar Features", icon: Layers3 },
  { id: 3, key: "plans", label: "3. Plan Defaults", icon: ShieldCheck },
  { id: 4, key: "access", label: "4. Client Overrides", icon: Settings2 },
];

const emptyProject = {
  name: "",
  code: "",
  description: "",
  status: "Active",
};

const emptyFeature = {
  code: "",
  name: "",
  route: "",
  category: "Sidebar",
  description: "",
  status: "Active",
};

function migratePlanName(name) {
  if (name === "Professional") return "Pro";
  if (name === "Enterprise") return "Ultimate";
  return name;
}

function loadInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return {
        projects: [],
        plans: DEFAULT_PLANS,
        planDefaults: [],
        clientAccess: [],
      };
    }

    const parsed = JSON.parse(saved);
    const savedPlans = Array.isArray(parsed.plans)
      ? parsed.plans.map(migratePlanName)
      : DEFAULT_PLANS;
    const plans = [...new Set([...DEFAULT_PLANS, ...savedPlans])];

    return {
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      plans,
      planDefaults: Array.isArray(parsed.planDefaults)
        ? parsed.planDefaults.map((item) => ({
            ...item,
            plan: migratePlanName(item.plan),
          }))
        : [],
      clientAccess: Array.isArray(parsed.clientAccess)
        ? parsed.clientAccess.map((item) => ({
            ...item,
            plan: migratePlanName(item.plan),
            overrides: item.overrides || {},
          }))
        : [],
    };
  } catch {
    return {
      projects: [],
      plans: DEFAULT_PLANS,
      planDefaults: [],
      clientAccess: [],
    };
  }
}

export default function FeatureControl() {
  const initial = useMemo(() => loadInitialState(), []);

  const [step, setStep] = useState(1);
  const [stepError, setStepError] = useState("");

  const [projects, setProjects] = useState(initial.projects);
  const [plans, setPlans] = useState(initial.plans);
  const [newPlanName, setNewPlanName] = useState("");
  const [planError, setPlanError] = useState("");

  const [planDefaults, setPlanDefaults] = useState(initial.planDefaults);
  const [clientAccess, setClientAccess] = useState(initial.clientAccess);

  const [selectedProjectId, setSelectedProjectId] = useState(
    initial.projects[0]?.id ?? null
  );
  const [selectedClientId, setSelectedClientId] = useState(
    initial.clientAccess[0]?.id ?? null
  );
  const [search, setSearch] = useState("");

  // PROJECT MODAL
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [projectForm, setProjectForm] = useState(emptyProject);
  const [projectError, setProjectError] = useState("");

  // FEATURE MODAL
  const [showFeatureModal, setShowFeatureModal] = useState(false);
  const [editingFeatureId, setEditingFeatureId] = useState(null);
  const [featureForm, setFeatureForm] = useState(emptyFeature);
  const [featureError, setFeatureError] = useState("");

  // CLIENT MODAL
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [accessClientName, setAccessClientName] = useState("");
  const [accessPlan, setAccessPlan] = useState(initial.plans[0] || "Basic");
  const [accessError, setAccessError] = useState("");

  const [viewFeature, setViewFeature] = useState(null);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ projects, plans, planDefaults, clientAccess })
    );
  }, [projects, plans, planDefaults, clientAccess]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const projectClients = useMemo(
    () => clientAccess.filter((c) => c.projectId === selectedProjectId),
    [clientAccess, selectedProjectId]
  );

  const selectedClient = useMemo(
    () =>
      projectClients.find((c) => c.id === selectedClientId) ||
      projectClients[0] ||
      null,
    [projectClients, selectedClientId]
  );

  useEffect(() => {
    if (!projectClients.length) {
      setSelectedClientId(null);
    } else if (!projectClients.some((c) => c.id === selectedClientId)) {
      setSelectedClientId(projectClients[0].id);
    }
  }, [projectClients, selectedClientId]);

  const stats = useMemo(() => {
    const allFeatures = projects.flatMap((p) => p.features || []);
    return {
      projects: projects.length,
      features: allFeatures.length,
      activeFeatures: allFeatures.filter((f) => f.status === "Active").length,
      clients: clientAccess.length,
    };
  }, [projects, clientAccess]);

  // STEP NAVIGATION
  const goToStep = (targetStep) => {
    if (targetStep > 1 && !selectedProject) {
      setStepError("First oru project create panni select pannunga.");
      return;
    }
    setStepError("");
    setStep(targetStep);
  };

  const handleNext = () => {
    if (step === 1 && !selectedProject) {
      setStepError("Next poga oru project create panni select pannunga.");
      return;
    }
    if (step === 2 && !(selectedProject?.features || []).length) {
      setStepError(
        "Next poga indha project-ku at least 1 sidebar feature add pannunga."
      );
      return;
    }
    setStepError("");
    setStep((prev) => Math.min(4, prev + 1));
  };

  const handleBack = () => {
    setStepError("");
    setStep((prev) => Math.max(1, prev - 1));
  };

  // PROJECT CRUD
  const openCreateProject = () => {
    setEditingProjectId(null);
    setProjectForm(emptyProject);
    setProjectError("");
    setShowProjectModal(true);
  };

  const openEditProject = (project) => {
    setEditingProjectId(project.id);
    setProjectForm({
      name: project.name,
      code: project.code,
      description: project.description || "",
      status: project.status || "Active",
    });
    setProjectError("");
    setShowProjectModal(true);
  };

  const saveProject = (e) => {
    e.preventDefault();
    const name = projectForm.name.trim();
    const code = projectForm.code.trim().toUpperCase();

    if (!name || !code) {
      return setProjectError("Project name and code required.");
    }

    const dup = projects.some(
      (p) =>
        p.code.toLowerCase() === code.toLowerCase() &&
        p.id !== editingProjectId
    );
    if (dup) {
      return setProjectError("Project code already exists.");
    }

    if (editingProjectId) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === editingProjectId
            ? { ...p, ...projectForm, name, code, description: projectForm.description.trim() }
            : p
        )
      );
    } else {
      const created = {
        id: Date.now(),
        ...projectForm,
        name,
        code,
        description: projectForm.description.trim(),
        features: [],
      };
      setProjects((prev) => [created, ...prev]);
      setSelectedProjectId(created.id);
      setStepError("");
    }
    setShowProjectModal(false);
  };

  const deleteProject = (projectId) => {
    if (!window.confirm("Delete this project and all its sidebar features?")) {
      return;
    }
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== projectId);
      if (selectedProjectId === projectId) {
        setSelectedProjectId(next[0]?.id ?? null);
      }
      return next;
    });
    setPlanDefaults((prev) => prev.filter((d) => d.projectId !== projectId));
    setClientAccess((prev) => prev.filter((c) => c.projectId !== projectId));
  };

  // SIDEBAR FEATURE CRUD
  const openAddFeature = () => {
    if (!selectedProject) return;
    setEditingFeatureId(null);
    setFeatureForm(emptyFeature);
    setFeatureError("");
    setShowFeatureModal(true);
  };

  const openEditFeature = (feature) => {
    setEditingFeatureId(feature.id);
    setFeatureForm({
      code: feature.code,
      name: feature.name,
      route: feature.route || "",
      category: feature.category || "Sidebar",
      description: feature.description || "",
      status: feature.status || "Active",
    });
    setFeatureError("");
    setShowFeatureModal(true);
  };

  const saveFeature = (e) => {
    e.preventDefault();
    if (!selectedProject) return;

    const code = featureForm.code.trim().toUpperCase();
    const name = featureForm.name.trim();
    if (!code || !name) {
      return setFeatureError("Feature code and name required.");
    }

    const dup = (selectedProject.features || []).some(
      (f) =>
        f.code.toLowerCase() === code.toLowerCase() &&
        f.id !== editingFeatureId
    );
    if (dup) {
      return setFeatureError("Feature code already exists in this project.");
    }

    const payload = {
      ...featureForm,
      code,
      name,
      route: featureForm.route.trim(),
      description: featureForm.description.trim(),
    };

    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== selectedProject.id) return p;
        const list = p.features || [];
        return {
          ...p,
          features: editingFeatureId
            ? list.map((f) => (f.id === editingFeatureId ? { ...f, ...payload } : f))
            : [{ id: Date.now(), ...payload }, ...list],
        };
      })
    );
    setStepError("");
    setShowFeatureModal(false);
  };

  const toggleFeatureStatus = (projectId, featureId) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          features: (p.features || []).map((f) =>
            f.id === featureId
              ? { ...f, status: f.status === "Active" ? "Inactive" : "Active" }
              : f
          ),
        };
      })
    );
  };

  const deleteFeature = (projectId, featureId) => {
    if (!window.confirm("Remove this sidebar feature?")) return;

    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, features: (p.features || []).filter((f) => f.id !== featureId) }
          : p
      )
    );
    setPlanDefaults((prev) =>
      prev.filter(
        (d) => !(d.projectId === projectId && d.featureId === featureId)
      )
    );
    setClientAccess((prev) =>
      prev.map((c) => {
        if (c.projectId !== projectId) return c;
        const nextOverrides = { ...(c.overrides || {}) };
        delete nextOverrides[featureId];
        return { ...c, overrides: nextOverrides };
      })
    );
    if (viewFeature?.id === featureId) setViewFeature(null);
  };

  // PLANS & DEFAULTS
  const addSubscriptionPlan = () => {
    const name = newPlanName.trim();
    if (!name) {
      setPlanError("Enter a plan name.");
      return;
    }
    if (plans.some((p) => p.toLowerCase() === name.toLowerCase())) {
      setPlanError("This plan already exists.");
      return;
    }
    setPlans((prev) => [...prev, name]);
    setNewPlanName("");
    setPlanError("");
  };

  const getPlanDefault = (projectId, plan, featureId) =>
    Boolean(
      planDefaults.find(
        (d) =>
          d.projectId === projectId &&
          d.plan === plan &&
          d.featureId === featureId
      )?.enabled
    );

  const setPlanDefault = (projectId, plan, featureId, enabled) => {
    setPlanDefaults((prev) => {
      const idx = prev.findIndex(
        (d) =>
          d.projectId === projectId &&
          d.plan === plan &&
          d.featureId === featureId
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], enabled };
        return copy;
      }
      return [
        ...prev,
        {
          id: Date.now() + Math.random(),
          projectId,
          plan,
          featureId,
          enabled,
        },
      ];
    });
  };

  // CLIENT ACCESS & OVERRIDES
  const openAccessModal = () => {
    if (!selectedProject) return;
    setAccessClientName("");
    setAccessPlan(plans[0] || "Basic");
    setAccessError("");
    setShowAccessModal(true);
  };

  const saveClientAccess = (e) => {
    e.preventDefault();
    if (!selectedProject) return;

    const client = accessClientName.trim();
    if (!client) return setAccessError("Client name required.");

    const dup = clientAccess.some(
      (c) =>
        c.client.toLowerCase() === client.toLowerCase() &&
        c.projectId === selectedProject.id
    );
    if (dup) return setAccessError("Client already assigned to this project.");

    const created = {
      id: Date.now(),
      client,
      projectId: selectedProject.id,
      plan: accessPlan,
      overrides: {},
    };
    setClientAccess((prev) => [created, ...prev]);
    setSelectedClientId(created.id);
    setShowAccessModal(false);
  };

  const changeClientPlan = (clientId, nextPlan) => {
    setClientAccess((prev) =>
      prev.map((c) =>
        c.id === clientId ? { ...c, plan: nextPlan, overrides: {} } : c
      )
    );
  };

  const setClientManualOverride = (clientId, featureId, enabled) => {
    setClientAccess((prev) =>
      prev.map((c) =>
        c.id === clientId
          ? { ...c, overrides: { ...(c.overrides || {}), [featureId]: enabled } }
          : c
      )
    );
  };

  const resetSingleOverride = (clientId, featureId) => {
    setClientAccess((prev) =>
      prev.map((c) => {
        if (c.id !== clientId) return c;
        const next = { ...(c.overrides || {}) };
        delete next[featureId];
        return { ...c, overrides: next };
      })
    );
  };

  const removeClientAccess = (clientId) => {
    if (!window.confirm("Remove client project access?")) return;
    setClientAccess((prev) => prev.filter((c) => c.id !== clientId));
  };

  const filteredFeatures = (selectedProject?.features || []).filter((f) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [f.code, f.name, f.route, f.category].some((v) =>
      (v || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="feature-control-page">
      {/* PAGE HEADER */}
      <div className="feature-control-heading">
        <div>
          <span className="feature-control-eyebrow">SUPERADMIN CONTROL</span>
          <h1>Feature Control</h1>
          <p>
            {selectedProject
              ? `Active Project: ${selectedProject.name} (${selectedProject.code})`
              : "Step-by-step project, sidebar feature, plan & client override setup."}
          </p>
        </div>

        <div className="feature-header-actions">
          {step === 1 && (
            <button className="feature-primary-btn" onClick={openCreateProject}>
              <Plus size={18} />
              Create Project
            </button>
          )}
          {step === 2 && selectedProject && (
            <button className="feature-primary-btn" onClick={openAddFeature}>
              <Plus size={18} />
              Add Sidebar Feature
            </button>
          )}
          {step === 4 && selectedProject && (
            <button className="feature-primary-btn" onClick={openAccessModal}>
              <Plus size={18} />
              Assign Client
            </button>
          )}
        </div>
      </div>

      {/* STATISTICS */}
      <div className="feature-stats">
        <div className="feature-stat-card">
          <FolderKanban size={20} />
          <div>
            <span>Projects</span>
            <h2>{stats.projects}</h2>
          </div>
        </div>
        <div className="feature-stat-card">
          <Layers3 size={20} />
          <div>
            <span>Sidebar Features</span>
            <h2>{stats.features}</h2>
          </div>
        </div>
        <div className="feature-stat-card">
          <CheckCircle2 size={20} />
          <div>
            <span>Active Features</span>
            <h2>{stats.activeFeatures}</h2>
          </div>
        </div>
        <div className="feature-stat-card">
          <Building2 size={20} />
          <div>
            <span>Clients</span>
            <h2>{stats.clients}</h2>
          </div>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="feature-tabs">
        {STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={step === item.id ? "active" : ""}
              onClick={() => goToStep(item.id)}
            >
              <Icon size={16} />
              {item.label}
            </button>
          );
        })}
      </div>

      {stepError && <div className="feature-form-error">{stepError}</div>}

      {/* STEP 1: PROJECTS */}
      {step === 1 && (
        <div className="feature-table-card">
          <div className="feature-section-heading">
            <div>
              <h3>Projects</h3>
              <p>Select a project and click Next to manage its sidebar features.</p>
            </div>
          </div>

          <div className="feature-table-wrap">
            <table className="feature-table">
              <thead>
                <tr>
                  <th>PROJECT</th>
                  <th>CODE</th>
                  <th>FEATURES</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {projects.length ? (
                  projects.map((p) => {
                    const isSelected = selectedProjectId === p.id;
                    return (
                      <tr
                        key={p.id}
                        className={isSelected ? "selected-row" : ""}
                        onClick={() => {
                          setSelectedProjectId(p.id);
                          setStepError("");
                        }}
                        style={{ cursor: "pointer" }}
                      >
                        <td>
                          <strong>{p.name}</strong>
                          <span>{p.description || "No description"}</span>
                        </td>
                        <td>
                          <b className="feature-code">{p.code}</b>
                        </td>
                        <td>{(p.features || []).length}</td>
                        <td>
                          <span
                            className={`feature-status ${(p.status || "Active").toLowerCase()}`}
                          >
                            {p.status || "Active"}
                          </span>
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="feature-actions">
                            <button
                              type="button"
                              title="Edit"
                              onClick={() => openEditProject(p)}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              className="feature-delete-action"
                              title="Delete"
                              onClick={() => deleteProject(p.id)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5" className="feature-empty">
                      No projects yet. Click <strong>Create Project</strong> to start.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STEP 2: SIDEBAR FEATURES */}
      {step === 2 && selectedProject && (
        <div className="feature-table-card">
          <div className="feature-section-heading">
            <div>
              <h3>{selectedProject.name} — Sidebar Features</h3>
              <p>Add/edit sidebar items that act as features for this project.</p>
            </div>
            <div className="feature-search">
              <Search size={16} />
              <input
                placeholder="Search feature, code, route..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="feature-table-wrap">
            <table className="feature-table">
              <thead>
                <tr>
                  <th>FEATURE</th>
                  <th>CODE</th>
                  <th>ROUTE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredFeatures.length ? (
                  filteredFeatures.map((f) => (
                    <tr key={f.id}>
                      <td>
                        <strong>{f.name}</strong>
                        <span>{f.description}</span>
                      </td>
                      <td>
                        <b className="feature-code">{f.code}</b>
                      </td>
                      <td>{f.route || "-"}</td>
                      <td>
                        <span
                          className={`feature-status ${(f.status || "Active").toLowerCase()}`}
                        >
                          {f.status}
                        </span>
                      </td>
                      <td>
                        <div className="feature-actions">
                          <button
                            type="button"
                            title="View"
                            onClick={() => setViewFeature(f)}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => openEditFeature(f)}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            title="Toggle Global Status"
                            onClick={() =>
                              toggleFeatureStatus(selectedProject.id, f.id)
                            }
                          >
                            <Power size={16} />
                          </button>
                          <button
                            type="button"
                            className="feature-delete-action"
                            title="Delete"
                            onClick={() => deleteFeature(selectedProject.id, f.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="feature-empty">
                      No sidebar features added yet. Click{" "}
                      <strong>Add Sidebar Feature</strong>.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STEP 3: SUBSCRIPTION PLAN DEFAULTS */}
      {step === 3 && selectedProject && (
        <div className="feature-table-card">
          <div className="feature-section-heading">
            <div>
              <h3>{selectedProject.name} — Subscription Plan Defaults</h3>
              <p>
                Default ON/OFF toggles per plan. Client plan change auto-resets
                manual overrides.
              </p>
            </div>
          </div>

          <div className="feature-plan-section">
            <div className="feature-plan-title">
              <h4>Subscription Plans</h4>
              <span>{plans.length} plans available</span>
            </div>

            <div className="feature-header-actions">
              <input
                type="text"
                value={newPlanName}
                onChange={(e) => {
                  setNewPlanName(e.target.value);
                  setPlanError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSubscriptionPlan();
                  }
                }}
                placeholder="Enter new plan name"
                aria-label="New subscription plan name"
              />
              <button
                type="button"
                className="feature-primary-btn"
                onClick={addSubscriptionPlan}
              >
                <Plus size={16} />
                Add Plan
              </button>
            </div>

            {planError && <div className="feature-form-error">{planError}</div>}

            <div className="feature-plan-list">
              {plans.map((plan) => (
                <div className="feature-plan-row" key={plan}>
                  <strong>{plan}</strong>
                  <span className="feature-status active">Available</span>
                </div>
              ))}
            </div>
          </div>

          {plans.map((plan) => (
            <div className="feature-plan-section" key={plan}>
              <div className="feature-plan-title">
                <h4>{plan} Plan</h4>
                <span>{selectedProject.name}</span>
              </div>

              <div className="feature-plan-list">
                {(selectedProject.features || []).map((f) => {
                  const enabled = getPlanDefault(selectedProject.id, plan, f.id);
                  return (
                    <div className="feature-plan-row" key={`${plan}-${f.id}`}>
                      <div>
                        <strong>{f.name}</strong>
                        <span>
                          {f.code}
                          {f.route ? ` · ${f.route}` : ""}
                        </span>
                      </div>
                      <label className="feature-switch">
                        <input
                          type="checkbox"
                          checked={enabled}
                          disabled={f.status !== "Active"}
                          onChange={(e) =>
                            setPlanDefault(
                              selectedProject.id,
                              plan,
                              f.id,
                              e.target.checked
                            )
                          }
                        />
                        <span className="feature-switch-slider" />
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* STEP 4: CLIENT OVERRIDES */}
      {step === 4 && selectedProject && (
        <div className="feature-access-layout">
          <div className="feature-client-panel">
            <div className="feature-section-heading">
              <div>
                <h3>Clients</h3>
                <p>Assigned to {selectedProject.name}</p>
              </div>
            </div>

            {projectClients.length ? (
              projectClients.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`feature-client-item ${
                    selectedClient?.id === c.id ? "selected" : ""
                  }`}
                  onClick={() => setSelectedClientId(c.id)}
                >
                  <div>
                    <strong>{c.client}</strong>
                    <small>{c.plan} Plan</small>
                  </div>
                </button>
              ))
            ) : (
              <div className="feature-empty">
                No clients yet. Click <strong>Assign Client</strong>.
              </div>
            )}
          </div>

          <div className="feature-client-details">
            {selectedClient ? (
              <>
                <div className="feature-section-heading">
                  <div>
                    <h3>{selectedClient.client}</h3>
                    <p>{selectedProject.name}</p>
                  </div>
                  <div className="feature-header-actions">
                    <select
                      value={selectedClient.plan}
                      onChange={(e) =>
                        changeClientPlan(selectedClient.id, e.target.value)
                      }
                    >
                      {plans.map((plan) => (
                        <option key={plan} value={plan}>
                          {plan}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="feature-remove-assignment"
                      onClick={() => removeClientAccess(selectedClient.id)}
                    >
                      <Trash2 size={15} />
                      Remove
                    </button>
                  </div>
                </div>

                <div className="feature-access-list">
                  {(selectedProject.features || []).map((f) => {
                    const override = selectedClient.overrides?.[f.id];
                    const baseEnabled = getPlanDefault(
                      selectedProject.id,
                      selectedClient.plan,
                      f.id
                    );
                    const effective =
                      selectedProject.status !== "Active" || f.status !== "Active"
                        ? false
                        : override ?? baseEnabled;
                    const isOverridden = override !== undefined;

                    return (
                      <div className="feature-access-row" key={f.id}>
                        <div>
                          <strong>{f.name}</strong>
                          <span>
                            {isOverridden
                              ? "Manual Override"
                              : "Subscription Default"}
                            {f.status !== "Active" ? " · Globally Inactive" : ""}
                          </span>
                        </div>
                        <div className="feature-access-controls">
                          {isOverridden && (
                            <button
                              type="button"
                              className="feature-reset-btn"
                              onClick={() =>
                                resetSingleOverride(selectedClient.id, f.id)
                              }
                            >
                              <RotateCcw size={14} />
                              Reset
                            </button>
                          )}
                          <span
                            className={`feature-access-state ${
                              effective ? "enabled" : "disabled"
                            }`}
                          >
                            {effective ? "ON" : "OFF"}
                          </span>
                          <label className="feature-switch">
                            <input
                              type="checkbox"
                              checked={effective}
                              disabled={
                                selectedProject.status !== "Active" ||
                                f.status !== "Active"
                              }
                              onChange={(e) =>
                                setClientManualOverride(
                                  selectedClient.id,
                                  f.id,
                                  e.target.checked
                                )
                              }
                            />
                            <span className="feature-switch-slider" />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="feature-empty">
                Assign or select a client on the left.
              </div>
            )}
          </div>
        </div>
      )}

      {/* WIZARD FOOTER */}
      <div className="feature-modal-footer" style={{ marginTop: 18 }}>
        <button
          type="button"
          className="feature-cancel-btn"
          onClick={handleBack}
          disabled={step === 1}
        >
          <ArrowLeft size={16} />
          Back
        </button>

        {step < 4 && (
          <button
            type="button"
            className="feature-primary-btn"
            onClick={handleNext}
          >
            Next
            <ArrowRight size={16} />
          </button>
        )}
      </div>

      {/* PROJECT MODAL */}
      {showProjectModal && (
        <div
          className="feature-modal-overlay"
          onMouseDown={() => setShowProjectModal(false)}
        >
          <div
            className="feature-modal"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="feature-modal-header">
              <h3>{editingProjectId ? "Edit Project" : "Create Project"}</h3>
              <button
                type="button"
                onClick={() => setShowProjectModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={saveProject} className="feature-modal-form">
              {projectError && (
                <div className="feature-form-error">{projectError}</div>
              )}
              <label>
                Project Name *
                <input
                  value={projectForm.name}
                  onChange={(e) =>
                    setProjectForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="e.g. ManjalKaru Admin"
                />
              </label>
              <label>
                Project Code *
                <input
                  value={projectForm.code}
                  onChange={(e) =>
                    setProjectForm((p) => ({ ...p, code: e.target.value }))
                  }
                  placeholder="e.g. MK-ADMIN"
                />
              </label>
              <label>
                Status
                <select
                  value={projectForm.status}
                  onChange={(e) =>
                    setProjectForm((p) => ({ ...p, status: e.target.value }))
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
              <label>
                Description
                <textarea
                  rows="2"
                  value={projectForm.description}
                  onChange={(e) =>
                    setProjectForm((p) => ({
                      ...p,
                      description: e.target.value,
                    }))
                  }
                />
              </label>
              <div className="feature-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowProjectModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="feature-primary-btn">
                  {editingProjectId ? "Save" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SIDEBAR FEATURE MODAL */}
      {showFeatureModal && (
        <div
          className="feature-modal-overlay"
          onMouseDown={() => setShowFeatureModal(false)}
        >
          <div
            className="feature-modal"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="feature-modal-header">
              <h3>
                {editingFeatureId ? "Edit Sidebar Feature" : "Add Sidebar Feature"}
              </h3>
              <button
                type="button"
                onClick={() => setShowFeatureModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={saveFeature} className="feature-modal-form">
              {featureError && (
                <div className="feature-form-error">{featureError}</div>
              )}
              <label>
                Feature Code *
                <input
                  value={featureForm.code}
                  onChange={(e) =>
                    setFeatureForm((f) => ({ ...f, code: e.target.value }))
                  }
                  placeholder="e.g. ATTENDANCE"
                />
              </label>
              <label>
                Sidebar Label / Feature Name *
                <input
                  value={featureForm.name}
                  onChange={(e) =>
                    setFeatureForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="e.g. Live Attendance"
                />
              </label>
              <label>
                Admin Route
                <input
                  value={featureForm.route}
                  onChange={(e) =>
                    setFeatureForm((f) => ({ ...f, route: e.target.value }))
                  }
                  placeholder="e.g. /attendance"
                />
              </label>
              <label>
                Category
                <select
                  value={featureForm.category}
                  onChange={(e) =>
                    setFeatureForm((f) => ({ ...f, category: e.target.value }))
                  }
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Description
                <textarea
                  rows="2"
                  value={featureForm.description}
                  onChange={(e) =>
                    setFeatureForm((f) => ({
                      ...f,
                      description: e.target.value,
                    }))
                  }
                />
              </label>
              <div className="feature-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowFeatureModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="feature-primary-btn">
                  {editingFeatureId ? "Save" : "Add Feature"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN CLIENT MODAL */}
      {showAccessModal && (
        <div
          className="feature-modal-overlay"
          onMouseDown={() => setShowAccessModal(false)}
        >
          <div
            className="feature-modal"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="feature-modal-header">
              <h3>Assign Client to {selectedProject?.name}</h3>
              <button
                type="button"
                onClick={() => setShowAccessModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={saveClientAccess} className="feature-modal-form">
              {accessError && (
                <div className="feature-form-error">{accessError}</div>
              )}
              <label>
                Client / Company Name *
                <input
                  value={accessClientName}
                  onChange={(e) => setAccessClientName(e.target.value)}
                  placeholder="Enter client name"
                />
              </label>
              <label>
                Subscription Plan *
                <select
                  value={accessPlan}
                  onChange={(e) => setAccessPlan(e.target.value)}
                >
                  {plans.map((plan) => (
                    <option key={plan} value={plan}>
                      {plan}
                    </option>
                  ))}
                </select>
              </label>
              <div className="feature-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowAccessModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="feature-primary-btn">
                  Assign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW FEATURE MODAL */}
      {viewFeature && (
        <div
          className="feature-modal-overlay"
          onMouseDown={() => setViewFeature(null)}
        >
          <div
            className="feature-modal"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="feature-modal-header">
              <h3>{viewFeature.name}</h3>
              <button type="button" onClick={() => setViewFeature(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="feature-detail-content">
              <div>
                <span>Code</span>
                <strong>{viewFeature.code}</strong>
              </div>
              <div>
                <span>Route</span>
                <strong>{viewFeature.route || "-"}</strong>
              </div>
              <div>
                <span>Category</span>
                <strong>{viewFeature.category || "-"}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{viewFeature.status}</strong>
              </div>
              <div>
                <span>Description</span>
                <strong>{viewFeature.description || "-"}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
