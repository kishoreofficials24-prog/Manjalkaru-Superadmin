
import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Building2,
  Users,
  UserRound,
  IndianRupee,
  Eye,
  Pencil,
  Trash2,
  X,
  BriefcaseBusiness,
  Mail,
  CalendarDays,
} from "lucide-react";
import "./Departments.css";

const initialDepartments = [
  {
    id: 1,
    code: "MK-DEV",
    name: "Development",
    head: "Arun Kumar",
    description: "Software development, application engineering and maintenance.",
    location: "Natham Office",
    budget: 100000,
    status: "Active",
    createdDate: "2026-01-01",
    employees: ["Arun Kumar", "Karthik"],
  },
  {
    id: 2,
    code: "MK-DES",
    name: "Design",
    head: "Priya",
    description: "UI/UX design, branding and product design.",
    location: "Natham Office",
    budget: 50000,
    status: "Active",
    createdDate: "2026-01-01",
    employees: ["Priya"],
  },
  {
    id: 3,
    code: "MK-MKT",
    name: "Marketing",
    head: "",
    description: "Marketing campaigns, lead generation and client acquisition.",
    location: "Natham Office",
    budget: 40000,
    status: "Active",
    createdDate: "2026-02-01",
    employees: [],
  },
  {
    id: 4,
    code: "MK-HR",
    name: "Human Resources",
    head: "",
    description: "Recruitment, employee relations and people operations.",
    location: "Natham Office",
    budget: 30000,
    status: "Inactive",
    createdDate: "2026-02-01",
    employees: [],
  },
];

const initialEmployeeOptions = [
  { name: "Arun Kumar", department: "Development", email: "arun@manjalkaru.com" },
  { name: "Priya", department: "Design", email: "priya@manjalkaru.com" },
  { name: "Karthik", department: "Development", email: "karthik@manjalkaru.com" },
];

const emptyForm = {
  code: "",
  name: "",
  head: "",
  description: "",
  location: "Natham Office",
  budget: "",
  status: "Active",
  createdDate: new Date().toISOString().slice(0, 10),
};

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function Departments() {
  const [departments, setDepartments] = useState(initialDepartments);
  const [employees] = useState(initialEmployeeOptions);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const [viewDepartment, setViewDepartment] = useState(null);

  const summary = useMemo(() => ({
    total: departments.length,
    active: departments.filter((item) => item.status === "Active").length,
    inactive: departments.filter((item) => item.status === "Inactive").length,
    employees: departments.reduce(
      (sum, item) => sum + item.employees.length,
      0
    ),
    totalBudget: departments
      .filter((item) => item.status === "Active")
      .reduce((sum, item) => sum + Number(item.budget || 0), 0),
  }), [departments]);

  const filteredDepartments = departments.filter((department) => {
    const query = search.toLowerCase();

    const matchesSearch = [
      department.code,
      department.name,
      department.head,
      department.description,
      department.location,
    ].some((value) => (value || "").toLowerCase().includes(query));

    const matchesStatus =
      statusFilter === "All" || department.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (department) => {
    setEditingId(department.id);
    setForm({
      code: department.code,
      name: department.name,
      head: department.head,
      description: department.description,
      location: department.location,
      budget: String(department.budget),
      status: department.status,
      createdDate: department.createdDate,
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

  const saveDepartment = (event) => {
    event.preventDefault();

    if (
      !form.code.trim() ||
      !form.name.trim() ||
      !form.createdDate ||
      form.budget === ""
    ) {
      setError("Please complete all required fields.");
      return;
    }

    const normalizedCode = form.code.trim().toUpperCase();

    const duplicateCode = departments.some(
      (department) =>
        department.code.toLowerCase() === normalizedCode.toLowerCase() &&
        department.id !== editingId
    );

    if (duplicateCode) {
      setError("This department code already exists.");
      return;
    }

    const duplicateName = departments.some(
      (department) =>
        department.name.toLowerCase() === form.name.trim().toLowerCase() &&
        department.id !== editingId
    );

    if (duplicateName) {
      setError("This department name already exists.");
      return;
    }

    const budget = Number(form.budget);

    if (!Number.isFinite(budget) || budget < 0) {
      setError("Please enter a valid department budget.");
      return;
    }

    const departmentData = {
      ...form,
      code: normalizedCode,
      name: form.name.trim(),
      head: form.head,
      description: form.description.trim(),
      location: form.location.trim(),
      budget,
    };

    if (editingId) {
      setDepartments((previous) =>
        previous.map((department) =>
          department.id === editingId
            ? { ...department, ...departmentData }
            : department
        )
      );

      setViewDepartment((previous) =>
        previous?.id === editingId
          ? { ...previous, ...departmentData }
          : previous
      );
    } else {
      setDepartments((previous) => [
        {
          ...departmentData,
          id: Date.now(),
          employees: [],
        },
        ...previous,
      ]);
    }

    closeModal();
  };

  const deleteDepartment = (department) => {
    if (department.employees.length > 0) {
      window.alert(
        "This department has employees assigned. Reassign them before deleting the department."
      );
      return;
    }

    const confirmed = window.confirm(
      `Delete the ${department.name} department?`
    );

    if (!confirmed) return;

    setDepartments((previous) =>
      previous.filter((item) => item.id !== department.id)
    );

    if (viewDepartment?.id === department.id) {
      setViewDepartment(null);
    }
  };

  const toggleDepartmentStatus = (department) => {
    const nextStatus =
      department.status === "Active" ? "Inactive" : "Active";

    setDepartments((previous) =>
      previous.map((item) =>
        item.id === department.id
          ? { ...item, status: nextStatus }
          : item
      )
    );

    setViewDepartment((previous) =>
      previous?.id === department.id
        ? { ...previous, status: nextStatus }
        : previous
    );
  };

  const getDepartmentEmployees = (department) =>
    department.employees
      .map((name) => employees.find((employee) => employee.name === name))
      .filter(Boolean);

  return (
    <div className="departments-page">
      <div className="departments-heading">
        <div>
          <span className="departments-eyebrow">TEAM MANAGEMENT</span>
          <h1>Departments</h1>
          <p>Organize company teams, department heads and employee allocation.</p>
        </div>

        <button className="departments-primary-btn" onClick={openAddModal}>
          <Plus size={18} /> Add Department
        </button>
      </div>

      <div className="departments-stats">
        <div className="departments-stat-card">
          <div className="departments-stat-icon neutral"><Building2 size={20} /></div>
          <div><span>Total Departments</span><h2>{summary.total}</h2></div>
        </div>

        <div className="departments-stat-card">
          <div className="departments-stat-icon green"><BriefcaseBusiness size={20} /></div>
          <div><span>Active Departments</span><h2>{summary.active}</h2></div>
        </div>

        <div className="departments-stat-card">
          <div className="departments-stat-icon red"><Building2 size={20} /></div>
          <div><span>Inactive Departments</span><h2>{summary.inactive}</h2></div>
        </div>

        <div className="departments-stat-card">
          <div className="departments-stat-icon gold"><Users size={20} /></div>
          <div><span>Allocated Employees</span><h2>{summary.employees}</h2></div>
        </div>

        <div className="departments-stat-card">
          <div className="departments-stat-icon purple"><IndianRupee size={20} /></div>
          <div><span>Active Budget</span><h2>{currency(summary.totalBudget)}</h2></div>
        </div>
      </div>

      <div className="departments-toolbar">
        <div className="departments-search">
          <Search size={18} />
          <input
            placeholder="Search department, code or department head..."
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
      </div>

      <div className="departments-list-heading">
        <div>
          <h3>Department Directory</h3>
          <p>{filteredDepartments.length} departments found</p>
        </div>
      </div>

      <div className="departments-grid">
        {filteredDepartments.length ? filteredDepartments.map((department) => {
          const teamMembers = getDepartmentEmployees(department);

          return (
            <div className="department-card" key={department.id}>
              <div className="department-card-top">
                <div className="department-icon"><Building2 size={21} /></div>
                <span className={`departments-status ${department.status.toLowerCase()}`}>
                  {department.status}
                </span>
              </div>

              <div className="department-card-title">
                <span>{department.code}</span>
                <h3>{department.name}</h3>
                <p>{department.description || "No department description provided."}</p>
              </div>

              <div className="department-head-info">
                <div className="department-head-avatar">
                  {department.head ? department.head.charAt(0).toUpperCase() : <UserRound size={17} />}
                </div>
                <div>
                  <span>Department Head</span>
                  <strong>{department.head || "Not assigned"}</strong>
                </div>
              </div>

              <div className="department-card-metrics">
                <div>
                  <Users size={16} />
                  <span>{department.employees.length} Employees</span>
                </div>
                <div>
                  <IndianRupee size={15} />
                  <span>{currency(department.budget)} Budget</span>
                </div>
              </div>

              <div className="department-card-footer">
                <button onClick={() => setViewDepartment(department)}>
                  <Eye size={15} /> View
                </button>
                <button onClick={() => openEditModal(department)}>
                  <Pencil size={15} /> Edit
                </button>
                <button
                  className="department-delete-btn"
                  onClick={() => deleteDepartment(department)}
                  title="Delete department"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          );
        }) : (
          <div className="departments-empty">
            <Building2 size={32} />
            <strong>No departments found</strong>
            <span>Try changing your filters or add a new department.</span>
          </div>
        )}
      </div>

      {showModal && (
        <div className="departments-modal-overlay" onMouseDown={closeModal}>
          <div className="departments-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="departments-modal-header">
              <div>
                <h2>{editingId ? "Edit Department" : "Create Department"}</h2>
                <p>Enter department details and assign a department head.</p>
              </div>
              <button type="button" onClick={closeModal}><X size={20} /></button>
            </div>

            <form onSubmit={saveDepartment}>
              <div className="departments-form-grid">
                <label>
                  Department Name <span>*</span>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g. Development"
                    required
                  />
                </label>

                <label>
                  Department Code <span>*</span>
                  <input
                    name="code"
                    value={form.code}
                    onChange={handleChange}
                    placeholder="e.g. MK-DEV"
                    required
                  />
                </label>

                <label>
                  Department Head
                  <select name="head" value={form.head} onChange={handleChange}>
                    <option value="">Select department head</option>
                    {employees.map((employee) => (
                      <option key={employee.name} value={employee.name}>
                        {employee.name} — {employee.department}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Office / Location
                  <input
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder="Enter office location"
                  />
                </label>

                <label>
                  Department Budget (₹) <span>*</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="budget"
                    value={form.budget}
                    onChange={handleChange}
                    placeholder="Enter budget"
                    required
                  />
                </label>

                <label>
                  Created Date <span>*</span>
                  <input
                    type="date"
                    name="createdDate"
                    value={form.createdDate}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Department Status
                  <select name="status" value={form.status} onChange={handleChange}>
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </label>

                <label className="departments-full-width">
                  Description
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Describe this department's responsibilities..."
                  />
                </label>
              </div>

              {error && <div className="departments-form-error">{error}</div>}

              <div className="departments-modal-footer">
                <button type="button" className="departments-cancel-btn" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="departments-primary-btn">
                  {editingId ? "Save Changes" : "Create Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewDepartment && (
        <div className="departments-modal-overlay" onMouseDown={() => setViewDepartment(null)}>
          <div className="departments-modal departments-detail-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="departments-modal-header">
              <div>
                <span className="departments-eyebrow">DEPARTMENT PROFILE</span>
                <h2>{viewDepartment.name}</h2>
                <p>{viewDepartment.code}</p>
              </div>
              <button type="button" onClick={() => setViewDepartment(null)}><X size={20} /></button>
            </div>

            <div className="departments-detail-content">
              <div className="departments-detail-summary">
                <div><span>Status</span><strong>{viewDepartment.status}</strong></div>
                <div><span>Employees</span><strong>{viewDepartment.employees.length}</strong></div>
                <div><span>Budget</span><strong>{currency(viewDepartment.budget)}</strong></div>
              </div>

              <div className="departments-detail-info">
                <div><span>Department Head</span><strong>{viewDepartment.head || "Not assigned"}</strong></div>
                <div><span>Office Location</span><strong>{viewDepartment.location || "Not provided"}</strong></div>
                <div><span>Created Date</span><strong>{formatDate(viewDepartment.createdDate)}</strong></div>
                <div><span>Department Code</span><strong>{viewDepartment.code}</strong></div>
              </div>

              <div className="departments-description-box">
                <span>Description</span>
                <p>{viewDepartment.description || "No description provided."}</p>
              </div>

              <div className="departments-team-section">
                <h3>Department Team</h3>
                {getDepartmentEmployees(viewDepartment).length ? (
                  getDepartmentEmployees(viewDepartment).map((employee) => (
                    <div className="departments-team-member" key={employee.name}>
                      <div className="department-head-avatar">
                        {employee.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <strong>{employee.name}</strong>
                        <span>{employee.department}</span>
                      </div>
                      <Mail size={15} />
                    </div>
                  ))
                ) : (
                  <p className="departments-no-team">No employee records are linked to this department yet.</p>
                )}
              </div>
            </div>

            <div className="departments-modal-footer">
              <button
                className="departments-cancel-btn"
                onClick={() => toggleDepartmentStatus(viewDepartment)}
              >
                {viewDepartment.status === "Active" ? "Deactivate" : "Activate"}
              </button>
              <button className="departments-cancel-btn" onClick={() => setViewDepartment(null)}>
                Close
              </button>
              <button className="departments-primary-btn" onClick={() => openEditModal(viewDepartment)}>
                <Pencil size={15} /> Edit Department
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Departments;
