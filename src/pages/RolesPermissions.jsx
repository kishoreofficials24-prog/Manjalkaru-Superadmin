
import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Users,
  Eye,
  Pencil,
  Trash2,
  X,
  Copy,
  LockKeyhole,
  Check,
  RotateCcw,
} from "lucide-react";
import "./RolesPermissions.css";

const permissionTypes = ["view", "create", "edit", "delete", "approve"];

const permissionLabels = {
  view: "View",
  create: "Create",
  edit: "Edit",
  delete: "Delete",
  approve: "Approve",
};

const modules = [
  { group: "Business Management", items: ["Organizations", "Projects", "Products", "Clients", "Sales", "Leads & Enquiries", "Contracts & Agreements"] },
  { group: "Control Center", items: ["Subscriptions", "Plans & Pricing", "Feature Control", "License Management", "Payments & Invoices"] },
  { group: "Team Management", items: ["Employees", "Roles & Permissions", "Departments"] },
  { group: "Operations", items: ["Support & Tickets", "Notifications", "Reports & Analytics", "Activity Logs"] },
  { group: "System Settings", items: ["General Settings", "Security Settings", "Integrations", "AI Assistant Settings"] },
];

const allModuleNames = modules.flatMap((group) => group.items);

const emptyPermissions = () =>
  Object.fromEntries(
    allModuleNames.map((module) => [
      module,
      Object.fromEntries(permissionTypes.map((type) => [type, false])),
    ])
  );

const fullPermissions = () =>
  Object.fromEntries(
    allModuleNames.map((module) => [
      module,
      Object.fromEntries(permissionTypes.map((type) => [type, true])),
    ])
  );

const createPreset = (allowedModules, allowedActions = ["view"]) => {
  const permissions = emptyPermissions();

  allowedModules.forEach((module) => {
    if (permissions[module]) {
      allowedActions.forEach((action) => {
        permissions[module][action] = true;
      });
    }
  });

  return permissions;
};

const initialRoles = [
  {
    id: 1,
    name: "Super Admin",
    code: "SUPER_ADMIN",
    description: "Complete access to all ManjalKaru platform modules and settings.",
    category: "System",
    status: "Active",
    protected: true,
    permissions: fullPermissions(),
  },
  {
    id: 2,
    name: "Admin",
    code: "ADMIN",
    description: "Manage business operations, clients, employees and projects.",
    category: "Management",
    status: "Active",
    protected: true,
    permissions: createPreset(
      allModuleNames.filter((item) => item !== "Roles & Permissions" && item !== "Security Settings"),
      ["view", "create", "edit", "delete", "approve"]
    ),
  },
  {
    id: 3,
    name: "Team Lead",
    code: "TEAM_LEAD",
    description: "Manage assigned team members, projects and team operations.",
    category: "Management",
    status: "Active",
    protected: false,
    permissions: createPreset(
      ["Projects", "Employees", "Departments", "Support & Tickets", "Notifications", "Reports & Analytics"],
      ["view", "create", "edit", "approve"]
    ),
  },
  {
    id: 4,
    name: "Developer",
    code: "DEVELOPER",
    description: "Access assigned development projects and technical tools.",
    category: "Technical",
    status: "Active",
    protected: false,
    permissions: createPreset(
      ["Projects", "Products", "Notifications", "Support & Tickets"],
      ["view", "create", "edit"]
    ),
  },
  {
    id: 5,
    name: "Viewer",
    code: "VIEWER",
    description: "Read-only access to approved business information.",
    category: "Custom",
    status: "Active",
    protected: false,
    permissions: createPreset(
      ["Projects", "Products", "Clients", "Reports & Analytics", "Notifications"],
      ["view"]
    ),
  },
];

const emptyRole = {
  name: "",
  code: "",
  description: "",
  category: "Custom",
  status: "Active",
  permissions: emptyPermissions(),
};

const countPermissions = (permissions) => {
  let count = 0;

  Object.values(permissions || {}).forEach((modulePermissions) => {
    count += Object.values(modulePermissions || {}).filter(Boolean).length;
  });

  return count;
};

function RolesPermissions() {
  const [roles, setRoles] = useState(initialRoles);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyRole);
  const [error, setError] = useState("");
  const [activeGroup, setActiveGroup] = useState(modules[0].group);

  const [viewRole, setViewRole] = useState(null);

  const summary = useMemo(() => ({
    total: roles.length,
    active: roles.filter((role) => role.status === "Active").length,
    inactive: roles.filter((role) => role.status === "Inactive").length,
    custom: roles.filter((role) => !role.protected).length,
  }), [roles]);

  const filteredRoles = roles.filter((role) => {
    const query = search.toLowerCase();

    const matchesSearch = [
      role.name,
      role.code,
      role.description,
      role.category,
    ].some((value) => (value || "").toLowerCase().includes(query));

    const matchesStatus =
      statusFilter === "All" || role.status === statusFilter;

    const matchesCategory =
      categoryFilter === "All" || role.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyRole);
    setActiveGroup(modules[0].group);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (role) => {
    setEditingId(role.id);
    setForm({
      ...role,
      permissions: JSON.parse(JSON.stringify(role.permissions)),
    });
    setActiveGroup(modules[0].group);
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyRole);
    setError("");
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const togglePermission = (moduleName, permission) => {
    setForm((previous) => ({
      ...previous,
      permissions: {
        ...previous.permissions,
        [moduleName]: {
          ...previous.permissions[moduleName],
          [permission]: !previous.permissions[moduleName][permission],
        },
      },
    }));
  };

  const toggleModule = (moduleName, enabled) => {
    setForm((previous) => ({
      ...previous,
      permissions: {
        ...previous.permissions,
        [moduleName]: Object.fromEntries(
          permissionTypes.map((type) => [type, enabled])
        ),
      },
    }));
  };

  const toggleGroup = (groupName, enabled) => {
    const group = modules.find((item) => item.group === groupName);
    if (!group) return;

    setForm((previous) => {
      const nextPermissions = { ...previous.permissions };

      group.items.forEach((moduleName) => {
        nextPermissions[moduleName] = Object.fromEntries(
          permissionTypes.map((type) => [type, enabled])
        );
      });

      return { ...previous, permissions: nextPermissions };
    });
  };

  const applyViewOnly = () => {
    setForm((previous) => {
      const nextPermissions = emptyPermissions();

      Object.keys(previous.permissions).forEach((moduleName) => {
        nextPermissions[moduleName].view =
          previous.permissions[moduleName]?.view || false;
      });

      return { ...previous, permissions: nextPermissions };
    });
  };

  const clearAllPermissions = () => {
    setForm((previous) => ({
      ...previous,
      permissions: emptyPermissions(),
    }));
  };

  const saveRole = (event) => {
    event.preventDefault();

    if (!form.name.trim() || !form.code.trim()) {
      setError("Role name and role code are required.");
      return;
    }

    const normalizedCode = form.code
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "_");

    const duplicateCode = roles.some(
      (role) =>
        role.code.toLowerCase() === normalizedCode.toLowerCase() &&
        role.id !== editingId
    );

    if (duplicateCode) {
      setError("This role code already exists.");
      return;
    }

    const roleData = {
      ...form,
      name: form.name.trim(),
      code: normalizedCode,
      description: form.description.trim(),
    };

    if (editingId) {
      setRoles((previous) =>
        previous.map((role) =>
          role.id === editingId
            ? { ...role, ...roleData }
            : role
        )
      );
    } else {
      setRoles((previous) => [
        ...previous,
        {
          ...roleData,
          id: Date.now(),
          protected: false,
        },
      ]);
    }

    closeModal();
  };

  const deleteRole = (role) => {
    if (role.protected) {
      window.alert("System roles cannot be deleted.");
      return;
    }

    const confirmed = window.confirm(
      `Delete the "${role.name}" role?`
    );

    if (!confirmed) return;

    setRoles((previous) =>
      previous.filter((item) => item.id !== role.id)
    );

    if (viewRole?.id === role.id) setViewRole(null);
  };

  const toggleRoleStatus = (role) => {
    if (role.protected) {
      window.alert("Protected system roles cannot be deactivated here.");
      return;
    }

    setRoles((previous) =>
      previous.map((item) =>
        item.id === role.id
          ? {
              ...item,
              status: item.status === "Active" ? "Inactive" : "Active",
            }
          : item
      )
    );
  };

  const duplicateRole = (role) => {
    const newRole = {
      ...role,
      id: Date.now(),
      name: `${role.name} Copy`,
      code: `${role.code}_COPY`,
      category: "Custom",
      description: `Copy of ${role.name}`,
      protected: false,
      permissions: JSON.parse(JSON.stringify(role.permissions)),
    };

    setRoles((previous) => [...previous, newRole]);
  };

  const selectedGroup = modules.find(
    (group) => group.group === activeGroup
  );

  const rolePermissionSummary = (role) => {
    const count = countPermissions(role.permissions);
    return `${count} permissions enabled`;
  };

  return (
    <div className="roles-page">
      <div className="roles-heading">
        <div>
          <span className="roles-eyebrow">ACCESS MANAGEMENT</span>
          <h1>Roles & Permissions</h1>
          <p>Control what each role can view, create, edit, delete and approve.</p>
        </div>

        <button className="roles-primary-btn" onClick={openAddModal}>
          <Plus size={18} /> Create Role
        </button>
      </div>

      <div className="roles-stats">
        <div className="roles-stat-card">
          <div className="roles-stat-icon neutral"><Shield size={20} /></div>
          <div><span>Total Roles</span><h2>{summary.total}</h2></div>
        </div>
        <div className="roles-stat-card">
          <div className="roles-stat-icon green"><ShieldCheck size={20} /></div>
          <div><span>Active Roles</span><h2>{summary.active}</h2></div>
        </div>
        <div className="roles-stat-card">
          <div className="roles-stat-icon red"><LockKeyhole size={20} /></div>
          <div><span>Inactive Roles</span><h2>{summary.inactive}</h2></div>
        </div>
        <div className="roles-stat-card">
          <div className="roles-stat-icon gold"><Users size={20} /></div>
          <div><span>Custom Roles</span><h2>{summary.custom}</h2></div>
        </div>
      </div>

      <div className="roles-toolbar">
        <div className="roles-search">
          <Search size={18} />
          <input
            placeholder="Search role name, code or description..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="All">All Categories</option>
          <option value="System">System</option>
          <option value="Management">Management</option>
          <option value="Technical">Technical</option>
          <option value="Custom">Custom</option>
        </select>
      </div>

      <div className="roles-table-card">
        <div className="roles-list-heading">
          <div>
            <h3>Role Directory</h3>
            <p>{filteredRoles.length} roles found</p>
          </div>
        </div>

        <div className="roles-table-wrap">
          <table className="roles-table">
            <thead>
              <tr>
                <th>ROLE</th>
                <th>ROLE CODE</th>
                <th>CATEGORY</th>
                <th>PERMISSIONS</th>
                <th>STATUS</th>
                <th>TYPE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredRoles.length ? filteredRoles.map((role) => (
                <tr key={role.id}>
                  <td>
                    <strong className="roles-name">{role.name}</strong>
                    <span className="roles-description">{role.description}</span>
                  </td>
                  <td><code className="roles-code">{role.code}</code></td>
                  <td><span className="roles-category">{role.category}</span></td>
                  <td><strong className="roles-permission-count">{rolePermissionSummary(role)}</strong></td>
                  <td>
                    <span className={`roles-status ${role.status.toLowerCase()}`}>
                      {role.status}
                    </span>
                  </td>
                  <td>
                    <span className={`roles-type ${role.protected ? "system" : "custom"}`}>
                      {role.protected ? "System" : "Custom"}
                    </span>
                  </td>
                  <td>
                    <div className="roles-actions">
                      <button title="View role" onClick={() => setViewRole(role)}><Eye size={16} /></button>
                      <button title="Edit permissions" onClick={() => openEditModal(role)}><Pencil size={16} /></button>
                      <button title="Duplicate role" onClick={() => duplicateRole(role)}><Copy size={16} /></button>
                      {!role.protected && (
                        <button className="roles-delete-action" title="Delete role" onClick={() => deleteRole(role)}>
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="7" className="roles-empty">
                    <Shield size={30} />
                    <strong>No roles found</strong>
                    <span>Try another search or create a new role.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="roles-modal-overlay" onMouseDown={closeModal}>
          <div className="roles-modal roles-editor-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="roles-modal-header">
              <div>
                <span className="roles-eyebrow">ROLE CONFIGURATION</span>
                <h2>{editingId ? "Edit Role & Permissions" : "Create New Role"}</h2>
                <p>Configure role details and module-wise access.</p>
              </div>
              <button type="button" onClick={closeModal}><X size={20} /></button>
            </div>

            <form onSubmit={saveRole}>
              <div className="roles-form-section">
                <h3>Role Details</h3>
                <div className="roles-form-grid">
                  <label>
                    Role Name <span>*</span>
                    <input name="name" value={form.name} onChange={handleFormChange} placeholder="e.g. Project Manager" required />
                  </label>
                  <label>
                    Role Code <span>*</span>
                    <input name="code" value={form.code} onChange={handleFormChange} placeholder="e.g. PROJECT_MANAGER" required />
                  </label>
                  <label>
                    Category
                    <select name="category" value={form.category} onChange={handleFormChange}>
                      <option>System</option>
                      <option>Management</option>
                      <option>Technical</option>
                      <option>Custom</option>
                    </select>
                  </label>
                  <label>
                    Status
                    <select name="status" value={form.status} onChange={handleFormChange}>
                      <option>Active</option>
                      <option>Inactive</option>
                    </select>
                  </label>
                  <label className="roles-full-width">
                    Description
                    <textarea name="description" rows="2" value={form.description} onChange={handleFormChange} placeholder="Describe the responsibilities of this role..." />
                  </label>
                </div>
              </div>

              <div className="roles-permission-heading">
                <div>
                  <h3>Module Permissions</h3>
                  <p>Select which actions this role can perform.</p>
                </div>
                <div className="roles-permission-tools">
                  <button type="button" onClick={applyViewOnly}>View Only</button>
                  <button type="button" onClick={clearAllPermissions}>Clear All</button>
                </div>
              </div>

              <div className="roles-permission-layout">
                <div className="roles-group-sidebar">
                  {modules.map((group) => (
                    <button
                      type="button"
                      key={group.group}
                      className={activeGroup === group.group ? "active" : ""}
                      onClick={() => setActiveGroup(group.group)}
                    >
                      <span>{group.group}</span>
                      <span className="roles-group-count">{group.items.length}</span>
                    </button>
                  ))}
                </div>

                <div className="roles-permission-content">
                  {selectedGroup && (
                    <>
                      <div className="roles-group-heading">
                        <div>
                          <h4>{selectedGroup.group}</h4>
                          <p>{selectedGroup.items.length} modules</p>
                        </div>
                        <div className="roles-group-actions">
                          <button type="button" onClick={() => toggleGroup(activeGroup, true)}>Select All</button>
                          <button type="button" onClick={() => toggleGroup(activeGroup, false)}>Clear</button>
                        </div>
                      </div>

                      <div className="roles-permission-grid">
                        <div className="roles-permission-row roles-permission-header">
                          <strong>MODULE</strong>
                          {permissionTypes.map((type) => (
                            <span key={type}>{permissionLabels[type]}</span>
                          ))}
                        </div>

                        {selectedGroup.items.map((moduleName) => (
                          <div className="roles-permission-row" key={moduleName}>
                            <strong>{moduleName}</strong>
                            {permissionTypes.map((type) => (
                              <label className="roles-checkbox-wrap" key={type}>
                                <input
                                  type="checkbox"
                                  checked={Boolean(form.permissions[moduleName]?.[type])}
                                  onChange={() => togglePermission(moduleName, type)}
                                />
                                <span className="roles-custom-checkbox"><Check size={12} /></span>
                              </label>
                            ))}
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="roles-permission-summary">
                <ShieldCheck size={17} />
                <span>{countPermissions(form.permissions)} permissions selected across {allModuleNames.length} modules</span>
              </div>

              {error && <div className="roles-form-error">{error}</div>}

              <div className="roles-modal-footer">
                <button type="button" className="roles-cancel-btn" onClick={closeModal}>Cancel</button>
                <button type="submit" className="roles-primary-btn">
                  {editingId ? "Save Changes" : "Create Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewRole && (
        <div className="roles-modal-overlay" onMouseDown={() => setViewRole(null)}>
          <div className="roles-modal roles-view-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="roles-modal-header">
              <div>
                <span className="roles-eyebrow">ROLE DETAILS</span>
                <h2>{viewRole.name}</h2>
                <p>{viewRole.code} · {viewRole.category}</p>
              </div>
              <button type="button" onClick={() => setViewRole(null)}><X size={20} /></button>
            </div>

            <div className="roles-view-content">
              <p className="roles-view-description">{viewRole.description}</p>
              <div className="roles-view-summary">
                <div><span>Role Status</span><strong>{viewRole.status}</strong></div>
                <div><span>Role Type</span><strong>{viewRole.protected ? "System Role" : "Custom Role"}</strong></div>
                <div><span>Permissions</span><strong>{countPermissions(viewRole.permissions)}</strong></div>
              </div>

              {modules.map((group) => (
                <div className="roles-view-group" key={group.group}>
                  <h4>{group.group}</h4>
                  {group.items.map((moduleName) => {
                    const permissions = viewRole.permissions[moduleName] || {};
                    const enabled = permissionTypes.filter((type) => permissions[type]);

                    return (
                      <div className="roles-view-module" key={moduleName}>
                        <span>{moduleName}</span>
                        <div>
                          {enabled.length ? enabled.map((type) => (
                            <span className="roles-view-chip" key={type}>{permissionLabels[type]}</span>
                          )) : <span className="roles-no-access">No access</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="roles-modal-footer">
              <button className="roles-cancel-btn" onClick={() => setViewRole(null)}>Close</button>
              <button className="roles-primary-btn" onClick={() => openEditModal(viewRole)}>
                <Pencil size={15} /> Edit Permissions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RolesPermissions;
