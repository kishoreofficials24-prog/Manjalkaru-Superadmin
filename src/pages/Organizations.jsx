import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Building2,
  X,
  Pencil,
  Trash2,
  Eye,
  Power,
  Mail,
  Phone,
  Globe,
  MapPin,
  Users,
  CheckCircle2,
  Building
} from "lucide-react";

import "./Organizations.css";

const emptyForm = {
  name: "",
  username: "",
  password: "",
  contactPerson: "",
  email: "",
  phone: "",
  website: "",
  address: "",
  status: "Active"
};

const normalize = (value) =>
  (value || "").trim().toLowerCase();

export default function Organizations() {
  const [organizations, setOrganizations] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewingOrganization, setViewingOrganization] =
    useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const filteredOrganizations = useMemo(() => {
    return organizations.filter((org) => {
      const matchesSearch =
        normalize(org.name).includes(normalize(search)) ||
        normalize(org.contactPerson).includes(
          normalize(search)
        ) ||
        normalize(org.email).includes(normalize(search));

      const matchesStatus =
        statusFilter === "All" ||
        org.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [organizations, search, statusFilter]);

  const activeCount = organizations.filter(
    (org) => org.status === "Active"
  ).length;

  const inactiveCount = organizations.filter(
    (org) => org.status === "Inactive"
  ).length;

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (org) => {
    setEditingId(org.id);

    setForm({
      name: org.name,
      username: org.username || "",
      password: "",
      contactPerson: org.contactPerson,
      email: org.email,
      phone: org.phone,
      website: org.website,
      address: org.address,
      status: org.status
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

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));

    setError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Organization name is required.");
      return;
    }

    if (!form.username.trim()) {
      setError("Username is required.");
      return;
    }

    if (!editingId && !form.password.trim()) {
      setError("Password is required.");
      return;
    }

    if (!form.contactPerson.trim()) {
      setError("Contact person is required.");
      return;
    }

    if (!form.email.trim()) {
      setError("Email address is required.");
      return;
    }

    if (!form.phone.trim()) {
      setError("Phone number is required.");
      return;
    }

    // Exclude the current organization during editing.
    const otherOrganizations = organizations.filter(
      (org) => org.id !== editingId
    );

    // Duplicate organization name validation.
    const duplicateName = otherOrganizations.some(
      (org) => normalize(org.name) === normalize(form.name)
    );

    if (duplicateName) {
      setError("Organization name already exists.");
      return;
    }

    // Duplicate username validation.
    const duplicateUsername = otherOrganizations.some(
      (org) =>
        normalize(org.username) === normalize(form.username)
    );

    if (duplicateUsername) {
      setError("Username already exists. Use another username.");
      return;
    }

    // Duplicate email validation.
    const duplicateEmail = otherOrganizations.some(
      (org) => normalize(org.email) === normalize(form.email)
    );

    if (duplicateEmail) {
      setError("Email address already exists.");
      return;
    }

    const cleanedForm = {
      ...form,
      name: form.name.trim(),
      username: form.username.trim(),
      email: form.email.trim()
    };

    if (editingId) {
      setOrganizations((previous) =>
        previous.map((org) =>
          org.id === editingId
            ? {
                ...org,
                ...cleanedForm,
                password: form.password.trim()
                  ? form.password
                  : org.password
              }
            : org
        )
      );
    } else {
      const newOrganization = {
        id: Date.now(),
        ...cleanedForm,
        createdAt: new Date().toLocaleDateString("en-IN")
      };

      setOrganizations((previous) => [
        newOrganization,
        ...previous
      ]);
    }

    closeModal();
  };

  const toggleStatus = (id) => {
    setOrganizations((previous) =>
      previous.map((org) =>
        org.id === id
          ? {
              ...org,
              status:
                org.status === "Active"
                  ? "Inactive"
                  : "Active"
            }
          : org
      )
    );
  };

  const deleteOrganization = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this organization?"
    );

    if (!confirmed) return;

    setOrganizations((previous) =>
      previous.filter((org) => org.id !== id)
    );
  };

  return (
    <div className="org-page">

      {/* PAGE HEADER */}

      <div className="org-page-header">
        <div>
          <div className="org-eyebrow">
            <Building2 size={15} />
            BUSINESS MANAGEMENT
          </div>

          <h1>Organizations</h1>

          <p>
            Manage all organizations registered under ManjalKaru.
          </p>
        </div>

        <button
          className="org-add-button"
          onClick={openAddModal}
        >
          <Plus size={19} />
          Add Organization
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="org-summary-grid">

        <div className="org-summary-card">
          <div className="org-summary-icon total">
            <Building2 size={22} />
          </div>

          <div>
            <span>Total Organizations</span>
            <h2>{organizations.length}</h2>
          </div>
        </div>

        <div className="org-summary-card">
          <div className="org-summary-icon active">
            <CheckCircle2 size={22} />
          </div>

          <div>
            <span>Active Organizations</span>
            <h2>{activeCount}</h2>
          </div>
        </div>

        <div className="org-summary-card">
          <div className="org-summary-icon inactive">
            <Power size={22} />
          </div>

          <div>
            <span>Inactive Organizations</span>
            <h2>{inactiveCount}</h2>
          </div>
        </div>

      </div>

      {/* ORGANIZATION TABLE */}

      <div className="org-table-container">

        <div className="org-table-toolbar">
          <div>
            <h2>All Organizations</h2>
            <p>
              View and manage your registered organizations
            </p>
          </div>

          <div className="org-table-filters">

            <div className="org-search">
              <Search size={18} />

              <input
                type="text"
                placeholder="Search organizations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value)
              }
              className="org-filter"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>

          </div>
        </div>

        <div className="org-table-scroll">
          <table className="org-table">

            <thead>
              <tr>
                <th>ORGANIZATION</th>
                <th>CONTACT PERSON</th>
                <th>EMAIL</th>
                <th>PHONE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredOrganizations.length > 0 ? (
                filteredOrganizations.map((org) => (
                  <tr key={org.id}>

                    <td>
                      <div className="org-name-cell">

                        <div className="org-company-icon">
                          <Building size={19} />
                        </div>

                        <div>
                          <strong>{org.name}</strong>
                          <span>
                            Added {org.createdAt || "Recently"}
                          </span>
                        </div>

                      </div>
                    </td>

                    <td>{org.contactPerson}</td>
                    <td>{org.email}</td>
                    <td>{org.phone}</td>

                    <td>
                      <span
                        className={`org-status ${
                          org.status === "Active"
                            ? "is-active"
                            : "is-inactive"
                        }`}
                      >
                        <span />
                        {org.status}
                      </span>
                    </td>

                    <td>
                      <div className="org-action-buttons">

                        <button
                          title="View"
                          onClick={() =>
                            setViewingOrganization(org)
                          }
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          title="Edit"
                          onClick={() => openEditModal(org)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          title={
                            org.status === "Active"
                              ? "Deactivate"
                              : "Activate"
                          }
                          onClick={() => toggleStatus(org.id)}
                        >
                          <Power size={17} />
                        </button>

                        <button
                          title="Delete"
                          className="org-delete-action"
                          onClick={() =>
                            deleteOrganization(org.id)
                          }
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6">

                    <div className="org-empty-state">

                      <div className="org-empty-icon">
                        <Building2 size={30} />
                      </div>

                      <h3>
                        {organizations.length === 0
                          ? "No organizations yet"
                          : "No matching organizations"}
                      </h3>

                      <p>
                        {organizations.length === 0
                          ? "Start by adding your first organization."
                          : "Try changing your search or status filter."}
                      </p>

                      {organizations.length === 0 && (
                        <button
                          className="org-add-button"
                          onClick={openAddModal}
                        >
                          <Plus size={18} />
                          Add Organization
                        </button>
                      )}

                    </div>

                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>

        <div className="org-table-footer">
          Showing {filteredOrganizations.length} of{" "}
          {organizations.length} organizations
        </div>

      </div>

      {/* ADD / EDIT MODAL */}

      {showModal && (
        <div
          className="org-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="org-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="org-modal-header">
              <div>
                <h2>
                  {editingId
                    ? "Edit Organization"
                    : "Add Organization"}
                </h2>

                <p>
                  Enter the organization details below.
                </p>
              </div>

              <button
                onClick={closeModal}
                className="org-modal-close"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="org-form-grid">

                {/* ORGANIZATION NAME */}

                <div className="org-form-group full">
                  <label>Organization Name *</label>

                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter organization name"
                  />
                </div>

                {/* USERNAME */}

                <div className="org-form-group">
                  <label>Username *</label>

                  <input
                    type="text"
                    name="username"
                    value={form.username}
                    onChange={handleChange}
                    placeholder="Enter admin username"
                    autoComplete="username"
                  />
                </div>

                {/* PASSWORD */}

                <div className="org-form-group">
                  <label>
                    Password {editingId ? "" : "*"}
                  </label>

                  <input
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder={
                      editingId
                        ? "Leave blank to keep password"
                        : "Enter admin password"
                    }
                    autoComplete="new-password"
                  />
                </div>

                {/* CONTACT PERSON */}

                <div className="org-form-group">
                  <label>Contact Person *</label>

                  <input
                    name="contactPerson"
                    value={form.contactPerson}
                    onChange={handleChange}
                    placeholder="Contact person name"
                  />
                </div>

                {/* EMAIL */}

                <div className="org-form-group">
                  <label>Email Address *</label>

                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="company@example.com"
                  />
                </div>

                {/* PHONE */}

                <div className="org-form-group">
                  <label>Phone Number *</label>

                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                  />
                </div>

                {/* WEBSITE */}

                <div className="org-form-group">
                  <label>Website</label>

                  <input
                    name="website"
                    value={form.website}
                    onChange={handleChange}
                    placeholder="www.example.com"
                  />
                </div>

                {/* ADDRESS */}

                <div className="org-form-group full">
                  <label>Address</label>

                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Enter complete organization address"
                    rows="3"
                  />
                </div>

                {/* STATUS */}

                <div className="org-form-group">
                  <label>Status</label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

              </div>

              {error && (
                <div className="org-form-error">
                  {error}
                </div>
              )}

              <div className="org-modal-footer">

                <button
                  type="button"
                  className="org-cancel-button"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="org-save-button"
                >
                  {editingId
                    ? "Save Changes"
                    : "Create Organization"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

      {/* VIEW DETAILS MODAL */}

      {viewingOrganization && (
        <div
          className="org-modal-overlay"
          onClick={() => setViewingOrganization(null)}
        >
          <div
            className="org-modal org-view-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="org-modal-header">
              <div>
                <h2>Organization Details</h2>
                <p>Complete organization information</p>
              </div>

              <button
                onClick={() => setViewingOrganization(null)}
                className="org-modal-close"
              >
                <X size={21} />
              </button>
            </div>

            <div className="org-view-company">

              <div className="org-view-company-icon">
                <Building2 size={28} />
              </div>

              <div>
                <h3>{viewingOrganization.name}</h3>

                <span
                  className={`org-status ${
                    viewingOrganization.status === "Active"
                      ? "is-active"
                      : "is-inactive"
                  }`}
                >
                  <span />
                  {viewingOrganization.status}
                </span>
              </div>

            </div>

            <div className="org-details-grid">

              <div>
                <Users size={18} />
                <span>Contact Person</span>
                <strong>
                  {viewingOrganization.contactPerson || "—"}
                </strong>
              </div>

              <div>
                <Mail size={18} />
                <span>Email Address</span>
                <strong>
                  {viewingOrganization.email || "—"}
                </strong>
              </div>

              <div>
                <Phone size={18} />
                <span>Phone Number</span>
                <strong>
                  {viewingOrganization.phone || "—"}
                </strong>
              </div>

              <div>
                <Globe size={18} />
                <span>Website</span>
                <strong>
                  {viewingOrganization.website || "—"}
                </strong>
              </div>

              <div className="full">
                <MapPin size={18} />
                <span>Address</span>
                <strong>
                  {viewingOrganization.address || "—"}
                </strong>
              </div>

            </div>

            <div className="org-modal-footer">

              <button
                className="org-cancel-button"
                onClick={() => setViewingOrganization(null)}
              >
                Close
              </button>

              <button
                className="org-save-button"
                onClick={() => {
                  setViewingOrganization(null);
                  openEditModal(viewingOrganization);
                }}
              >
                <Pencil size={16} />
                Edit Organization
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}