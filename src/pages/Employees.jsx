
import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  Users,
  UserCheck,
  UserX,
  BriefcaseBusiness,
  Mail,
  Phone,
  CalendarDays,
  IndianRupee,
  Download,
} from "lucide-react";
import "./Employees.css";

const initialEmployees = [
  {
    id: 1,
    employeeId: "MK-EMP-001",
    name: "Arun Kumar",
    email: "arun@manjalkaru.com",
    phone: "9876543210",
    department: "Development",
    designation: "Full Stack Developer",
    employmentType: "Full Time",
    joiningDate: "2026-01-05",
    salary: 18000,
    status: "Active",
    address: "Natham, Dindigul",
    notes: "React and Node.js developer",
  },
  {
    id: 2,
    employeeId: "MK-EMP-002",
    name: "Priya",
    email: "priya@manjalkaru.com",
    phone: "9876501234",
    department: "Design",
    designation: "UI/UX Designer",
    employmentType: "Full Time",
    joiningDate: "2026-02-10",
    salary: 16000,
    status: "Active",
    address: "Dindigul",
    notes: "",
  },
  {
    id: 3,
    employeeId: "MK-EMP-003",
    name: "Karthik",
    email: "karthik@manjalkaru.com",
    phone: "9876512345",
    department: "Development",
    designation: "Frontend Developer",
    employmentType: "Intern",
    joiningDate: "2026-10-01",
    salary: 8000,
    status: "On Leave",
    address: "Natham",
    notes: "Frontend development intern",
  },
];

const emptyForm = {
  employeeId: "",
  name: "",
  email: "",
  phone: "",
  department: "",
  designation: "",
  employmentType: "Full Time",
  joiningDate: "",
  salary: "",
  status: "Active",
  address: "",
  notes: "",
};

const departments = [
  "Development",
  "Design",
  "Testing / QA",
  "Marketing",
  "Sales",
  "Human Resources",
  "Finance & Accounts",
  "Administration",
  "Support",
  "Other",
];

const employmentTypes = [
  "Full Time",
  "Part Time",
  "Intern",
  "Contract",
  "Freelancer",
];

const statusOptions = [
  "Active",
  "On Leave",
  "Resigned",
  "Terminated",
];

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

const generateEmployeeId = (count) =>
  `MK-EMP-${String(count + 1).padStart(3, "0")}`;

function Employees() {
  const [employees, setEmployees] = useState(initialEmployees);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const [viewEmployee, setViewEmployee] = useState(null);

  const summary = useMemo(() => {
    return {
      total: employees.length,
      active: employees.filter((item) => item.status === "Active").length,
      onLeave: employees.filter((item) => item.status === "On Leave").length,
      inactive: employees.filter((item) =>
        ["Resigned", "Terminated"].includes(item.status)
      ).length,
      monthlyPayroll: employees
        .filter((item) => item.status === "Active")
        .reduce((sum, item) => sum + (Number(item.salary) || 0), 0),
    };
  }, [employees]);

  const filteredEmployees = employees.filter((employee) => {
    const query = search.toLowerCase();

    const matchesSearch = [
      employee.employeeId,
      employee.name,
      employee.email,
      employee.phone,
      employee.designation,
      employee.department,
    ].some((value) => (value || "").toLowerCase().includes(query));

    const matchesDepartment =
      departmentFilter === "All" ||
      employee.department === departmentFilter;

    const matchesStatus =
      statusFilter === "All" || employee.status === statusFilter;

    const matchesType =
      typeFilter === "All" || employee.employmentType === typeFilter;

    return (
      matchesSearch &&
      matchesDepartment &&
      matchesStatus &&
      matchesType
    );
  });

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      employeeId: generateEmployeeId(employees.length),
      joiningDate: new Date().toISOString().slice(0, 10),
    });
    setError("");
    setShowModal(true);
  };

  const openEditModal = (employee) => {
    setEditingId(employee.id);
    setForm({
      employeeId: employee.employeeId,
      name: employee.name,
      email: employee.email,
      phone: employee.phone,
      department: employee.department,
      designation: employee.designation,
      employmentType: employee.employmentType,
      joiningDate: employee.joiningDate,
      salary: String(employee.salary),
      status: employee.status,
      address: employee.address || "",
      notes: employee.notes || "",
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

  const saveEmployee = (event) => {
    event.preventDefault();

    if (
      !form.employeeId.trim() ||
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.department ||
      !form.designation.trim() ||
      !form.joiningDate ||
      form.salary === ""
    ) {
      setError("Please complete all required fields.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!/^[0-9+\-\s]{7,15}$/.test(form.phone.trim())) {
      setError("Please enter a valid phone number.");
      return;
    }

    const salary = Number(form.salary);

    if (!Number.isFinite(salary) || salary < 0) {
      setError("Please enter a valid salary amount.");
      return;
    }

    const duplicateId = employees.some(
      (employee) =>
        employee.employeeId.toLowerCase() ===
          form.employeeId.trim().toLowerCase() &&
        employee.id !== editingId
    );

    if (duplicateId) {
      setError("This employee ID already exists.");
      return;
    }

    const duplicateEmail = employees.some(
      (employee) =>
        employee.email.toLowerCase() ===
          form.email.trim().toLowerCase() &&
        employee.id !== editingId
    );

    if (duplicateEmail) {
      setError("This email address is already registered.");
      return;
    }

    const employeeData = {
      ...form,
      employeeId: form.employeeId.trim(),
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      designation: form.designation.trim(),
      salary,
      address: form.address.trim(),
      notes: form.notes.trim(),
    };

    if (editingId) {
      setEmployees((previous) =>
        previous.map((employee) =>
          employee.id === editingId
            ? { ...employee, ...employeeData }
            : employee
        )
      );
    } else {
      setEmployees((previous) => [
        { ...employeeData, id: Date.now() },
        ...previous,
      ]);
    }

    closeModal();
  };

  const deleteEmployee = (employee) => {
    const confirmed = window.confirm(
      `Delete ${employee.name} from the employee directory?`
    );

    if (!confirmed) return;

    setEmployees((previous) =>
      previous.filter((item) => item.id !== employee.id)
    );

    if (viewEmployee?.id === employee.id) {
      setViewEmployee(null);
    }
  };

  const exportEmployees = () => {
    const headers = [
      "Employee ID",
      "Name",
      "Email",
      "Phone",
      "Department",
      "Designation",
      "Employment Type",
      "Joining Date",
      "Monthly Salary",
      "Status",
    ];

    const rows = filteredEmployees.map((employee) => [
      employee.employeeId,
      employee.name,
      employee.email,
      employee.phone,
      employee.department,
      employee.designation,
      employee.employmentType,
      employee.joiningDate,
      employee.salary,
      employee.status,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "manjalkaru-employees.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSearch("");
    setDepartmentFilter("All");
    setStatusFilter("All");
    setTypeFilter("All");
  };

  return (
    <div className="employees-page">
      <div className="employees-heading">
        <div>
          <span className="employees-eyebrow">TEAM MANAGEMENT</span>
          <h1>Employees</h1>
          <p>Manage your team members, employee profiles and employment details.</p>
        </div>

        <div className="employees-heading-actions">
          <button className="employees-export-btn" onClick={exportEmployees}>
            <Download size={16} /> Export
          </button>
          <button className="employees-primary-btn" onClick={openAddModal}>
            <Plus size={18} /> Add Employee
          </button>
        </div>
      </div>

      <div className="employees-stats">
        <div className="employees-stat-card">
          <div className="employees-stat-icon neutral"><Users size={20} /></div>
          <div>
            <span>Total Employees</span>
            <h2>{summary.total}</h2>
          </div>
        </div>

        <div className="employees-stat-card">
          <div className="employees-stat-icon green"><UserCheck size={20} /></div>
          <div>
            <span>Active Employees</span>
            <h2>{summary.active}</h2>
          </div>
        </div>

        <div className="employees-stat-card">
          <div className="employees-stat-icon orange"><CalendarDays size={20} /></div>
          <div>
            <span>On Leave</span>
            <h2>{summary.onLeave}</h2>
          </div>
        </div>

        <div className="employees-stat-card">
          <div className="employees-stat-icon red"><UserX size={20} /></div>
          <div>
            <span>Inactive</span>
            <h2>{summary.inactive}</h2>
          </div>
        </div>

        <div className="employees-stat-card">
          <div className="employees-stat-icon gold"><IndianRupee size={20} /></div>
          <div>
            <span>Monthly Payroll</span>
            <h2>{currency(summary.monthlyPayroll)}</h2>
          </div>
        </div>
      </div>

      <div className="employees-toolbar">
        <div className="employees-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search name, employee ID, email or designation..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={departmentFilter}
          onChange={(event) => setDepartmentFilter(event.target.value)}
        >
          <option value="All">All Departments</option>
          {departments.map((department) => (
            <option key={department}>{department}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          {statusOptions.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
        >
          <option value="All">All Employment Types</option>
          {employmentTypes.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>

        <button className="employees-reset-btn" onClick={resetFilters}>
          Reset
        </button>
      </div>

      <div className="employees-list-card">
        <div className="employees-list-heading">
          <div>
            <h3>Employee Directory</h3>
            <p>{filteredEmployees.length} employees found</p>
          </div>
        </div>

        <div className="employees-table-wrap">
          <table className="employees-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>DEPARTMENT</th>
                <th>DESIGNATION</th>
                <th>EMPLOYMENT</th>
                <th>JOINING DATE</th>
                <th>MONTHLY SALARY</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredEmployees.length > 0 ? (
                filteredEmployees.map((employee) => (
                  <tr key={employee.id}>
                    <td>
                      <div className="employees-person-cell">
                        <div className="employees-avatar">
                          {employee.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong>{employee.name}</strong>
                          <span>{employee.employeeId}</span>
                          <small>{employee.email}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="employees-department">
                        {employee.department}
                      </span>
                    </td>

                    <td>{employee.designation}</td>

                    <td>
                      <span className="employees-type">
                        {employee.employmentType}
                      </span>
                    </td>

                    <td>{formatDate(employee.joiningDate)}</td>

                    <td className="employees-salary">
                      {currency(employee.salary)}
                    </td>

                    <td>
                      <span className={`employees-status ${employee.status.toLowerCase().replace(/\s+/g, "-")}`}>
                        {employee.status}
                      </span>
                    </td>

                    <td>
                      <div className="employees-actions">
                        <button
                          title="View employee"
                          onClick={() => setViewEmployee(employee)}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          title="Edit employee"
                          onClick={() => openEditModal(employee)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="employees-delete-action"
                          title="Delete employee"
                          onClick={() => deleteEmployee(employee)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="employees-empty">
                    <Users size={32} />
                    <strong>No employees found</strong>
                    <span>Try changing the filters or add a new employee.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="employees-modal-overlay" onMouseDown={closeModal}>
          <div
            className="employees-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="employees-modal-header">
              <div>
                <h2>{editingId ? "Edit Employee" : "Add New Employee"}</h2>
                <p>Enter the employee's personal and employment information.</p>
              </div>
              <button type="button" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveEmployee}>
              <div className="employees-form-section">
                <h3>Personal Information</h3>

                <div className="employees-form-grid">
                  <label>
                    Employee ID <span>*</span>
                    <input
                      name="employeeId"
                      value={form.employeeId}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label>
                    Full Name <span>*</span>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Enter employee name"
                      required
                    />
                  </label>

                  <label>
                    Email Address <span>*</span>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="name@example.com"
                      required
                    />
                  </label>

                  <label>
                    Phone Number <span>*</span>
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="Enter phone number"
                      required
                    />
                  </label>

                  <label className="employees-full-width">
                    Address
                    <textarea
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      rows="2"
                      placeholder="Enter employee address"
                    />
                  </label>
                </div>
              </div>

              <div className="employees-form-section">
                <h3>Employment Information</h3>

                <div className="employees-form-grid">
                  <label>
                    Department <span>*</span>
                    <select
                      name="department"
                      value={form.department}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select department</option>
                      {departments.map((department) => (
                        <option key={department}>{department}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Designation <span>*</span>
                    <input
                      name="designation"
                      value={form.designation}
                      onChange={handleChange}
                      placeholder="e.g. Full Stack Developer"
                      required
                    />
                  </label>

                  <label>
                    Employment Type
                    <select
                      name="employmentType"
                      value={form.employmentType}
                      onChange={handleChange}
                    >
                      {employmentTypes.map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Joining Date <span>*</span>
                    <input
                      type="date"
                      name="joiningDate"
                      value={form.joiningDate}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label>
                    Monthly Salary (₹) <span>*</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      name="salary"
                      value={form.salary}
                      onChange={handleChange}
                      placeholder="Enter monthly salary"
                      required
                    />
                  </label>

                  <label>
                    Employment Status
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

                  <label className="employees-full-width">
                    Notes
                    <textarea
                      name="notes"
                      value={form.notes}
                      onChange={handleChange}
                      rows="3"
                      placeholder="Additional employee notes..."
                    />
                  </label>
                </div>
              </div>

              {error && <div className="employees-form-error">{error}</div>}

              <div className="employees-modal-footer">
                <button
                  type="button"
                  className="employees-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="employees-primary-btn">
                  {editingId ? "Save Changes" : "Add Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewEmployee && (
        <div
          className="employees-modal-overlay"
          onMouseDown={() => setViewEmployee(null)}
        >
          <div
            className="employees-modal employees-detail-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="employees-modal-header">
              <div>
                <span className="employees-eyebrow">EMPLOYEE PROFILE</span>
                <h2>{viewEmployee.name}</h2>
                <p>{viewEmployee.employeeId}</p>
              </div>
              <button type="button" onClick={() => setViewEmployee(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="employees-profile-top">
              <div className="employees-profile-avatar">
                {viewEmployee.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3>{viewEmployee.name}</h3>
                <p>{viewEmployee.designation}</p>
                <span className={`employees-status ${viewEmployee.status.toLowerCase().replace(/\s+/g, "-")}`}>
                  {viewEmployee.status}
                </span>
              </div>
            </div>

            <div className="employees-detail-grid">
              <div>
                <Mail size={16} />
                <span>Email Address</span>
                <strong>{viewEmployee.email}</strong>
              </div>
              <div>
                <Phone size={16} />
                <span>Phone Number</span>
                <strong>{viewEmployee.phone}</strong>
              </div>
              <div>
                <BriefcaseBusiness size={16} />
                <span>Department</span>
                <strong>{viewEmployee.department}</strong>
              </div>
              <div>
                <Users size={16} />
                <span>Employment Type</span>
                <strong>{viewEmployee.employmentType}</strong>
              </div>
              <div>
                <CalendarDays size={16} />
                <span>Joining Date</span>
                <strong>{formatDate(viewEmployee.joiningDate)}</strong>
              </div>
              <div>
                <IndianRupee size={16} />
                <span>Monthly Salary</span>
                <strong>{currency(viewEmployee.salary)}</strong>
              </div>
            </div>

            <div className="employees-profile-extra">
              <span>Address</span>
              <p>{viewEmployee.address || "Not provided"}</p>
              <span>Notes</span>
              <p>{viewEmployee.notes || "No additional notes"}</p>
            </div>

            <div className="employees-modal-footer">
              <button
                className="employees-cancel-btn"
                onClick={() => setViewEmployee(null)}
              >
                Close
              </button>
              <button
                className="employees-primary-btn"
                onClick={() => openEditModal(viewEmployee)}
              >
                <Pencil size={15} /> Edit Employee
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Employees;
