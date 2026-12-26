
import React, { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Building2,
  Users,
  UserCheck,
  UserX,
  Eye,
  Pencil,
  Trash2,
  X,
  Globe,
  Mail,
  Phone,
  MapPin,
  Package,
  ChevronDown,
} from "lucide-react";
import "./Clients.css";

const emptyForm = {
  companyName: "",
  organization: "",
  contactPerson: "",
  email: "",
  phone: "",
  website: "",
  product: "",
  address: "",
  status: "Active",
};

function Clients() {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const stats = useMemo(() => ({
    total: clients.length,
    active: clients.filter((client) => client.status === "Active").length,
    inactive: clients.filter((client) => client.status === "Inactive").length,
    suspended: clients.filter((client) => client.status === "Suspended").length,
  }), [clients]);

  const filteredClients = useMemo(() => {
    const term = search.toLowerCase().trim();

    return clients.filter((client) => {
      const matchesSearch = [
        client.companyName,
        client.organization,
        client.contactPerson,
        client.email,
        client.product,
      ].some((value) => value.toLowerCase().includes(term));

      const matchesStatus =
        statusFilter === "All" || client.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [clients, search, statusFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (client) => {
    setEditingId(client.id);
    setForm({ ...client });
    setError("");
    setShowModal(true);
    setSelectedClient(null);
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

    if (
      !form.companyName.trim() ||
      !form.organization.trim() ||
      !form.contactPerson.trim() ||
      !form.email.trim() ||
      !form.phone.trim()
    ) {
      setError("Please fill all required fields.");
      return;
    }

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
    if (!emailValid) {
      setError("Please enter a valid email address.");
      return;
    }

    const duplicate = clients.some(
      (client) =>
        client.email.toLowerCase() === form.email.toLowerCase() &&
        client.id !== editingId
    );

    if (duplicate) {
      setError("A client with this email already exists.");
      return;
    }

    if (editingId) {
      setClients((previous) =>
        previous.map((client) =>
          client.id === editingId
            ? { ...form, id: editingId }
            : client
        )
      );
    } else {
      setClients((previous) => [
        ...previous,
        {
          ...form,
          id: `CL-${Date.now().toString().slice(-6)}`,
          createdAt: new Date().toLocaleDateString("en-IN"),
        },
      ]);
    }

    closeModal();
  };

  const updateStatus = (id, status) => {
    setClients((previous) =>
      previous.map((client) =>
        client.id === id ? { ...client, status } : client
      )
    );

    setSelectedClient((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );
  };

  const deleteClient = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this client?"
    );

    if (!confirmed) return;

    setClients((previous) =>
      previous.filter((client) => client.id !== id)
    );
    setSelectedClient(null);
  };

  const getStatusClass = (status) => {
    if (status === "Active") return "clients-status-active";
    if (status === "Inactive") return "clients-status-inactive";
    return "clients-status-suspended";
  };

  return (
    <div className="clients-page">
      <div className="clients-heading">
        <div>
          <span className="clients-eyebrow">BUSINESS MANAGEMENT</span>
          <h1>Clients</h1>
          <p>Manage companies using ManjalKaru products and services.</p>
        </div>

        <button className="clients-primary-btn" onClick={openAddModal}>
          <Plus size={18} />
          Add Client
        </button>
      </div>

      <div className="clients-stats">
        <div className="clients-stat-card">
          <div className="clients-stat-icon clients-icon-total">
            <Building2 size={20} />
          </div>
          <div>
            <span>Total Clients</span>
            <h2>{stats.total}</h2>
          </div>
        </div>

        <div className="clients-stat-card">
          <div className="clients-stat-icon clients-icon-active">
            <UserCheck size={20} />
          </div>
          <div>
            <span>Active</span>
            <h2>{stats.active}</h2>
          </div>
        </div>

        <div className="clients-stat-card">
          <div className="clients-stat-icon clients-icon-inactive">
            <UserX size={20} />
          </div>
          <div>
            <span>Inactive</span>
            <h2>{stats.inactive}</h2>
          </div>
        </div>

        <div className="clients-stat-card">
          <div className="clients-stat-icon clients-icon-suspended">
            <Users size={20} />
          </div>
          <div>
            <span>Suspended</span>
            <h2>{stats.suspended}</h2>
          </div>
        </div>
      </div>

      <div className="clients-content-card">
        <div className="clients-toolbar">
          <div className="clients-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search company, contact, email or product..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="clients-filter">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Suspended">Suspended</option>
            </select>
            <ChevronDown size={15} />
          </div>
        </div>

        <div className="clients-table-wrap">
          <table className="clients-table">
            <thead>
              <tr>
                <th>CLIENT COMPANY</th>
                <th>ORGANIZATION</th>
                <th>CONTACT PERSON</th>
                <th>PRODUCT</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredClients.length > 0 ? (
                filteredClients.map((client) => (
                  <tr key={client.id}>
                    <td>
                      <div className="clients-company-cell">
                        <div className="clients-company-avatar">
                          {client.companyName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong>{client.companyName}</strong>
                          <small>{client.id}</small>
                        </div>
                      </div>
                    </td>

                    <td>{client.organization}</td>
                    <td>
                      <div className="clients-contact-cell">
                        <strong>{client.contactPerson}</strong>
                        <small>{client.email}</small>
                      </div>
                    </td>
                    <td>{client.product || "—"}</td>
                    <td>
                      <span className={`clients-status ${getStatusClass(client.status)}`}>
                        {client.status}
                      </span>
                    </td>
                    <td>
                      <div className="clients-actions">
                        <button
                          title="View"
                          onClick={() => setSelectedClient(client)}
                        >
                          <Eye size={17} />
                        </button>
                        <button
                          title="Edit"
                          onClick={() => openEditModal(client)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          title="Delete"
                          className="clients-delete-action"
                          onClick={() => deleteClient(client.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6">
                    <div className="clients-empty">
                      <div className="clients-empty-icon">
                        <Building2 size={27} />
                      </div>
                      <h3>{search || statusFilter !== "All" ? "No matching clients" : "No clients added yet"}</h3>
                      <p>
                        {search || statusFilter !== "All"
                          ? "Try changing your search or filter."
                          : "Add your first client company to get started."}
                      </p>
                      {!search && statusFilter === "All" && (
                        <button
                          className="clients-primary-btn"
                          onClick={openAddModal}
                        >
                          <Plus size={17} />
                          Add First Client
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="clients-table-footer">
          Showing {filteredClients.length} of {clients.length} clients
        </div>
      </div>

      {showModal && (
        <div className="clients-modal-backdrop" onMouseDown={closeModal}>
          <div
            className="clients-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="clients-modal-header">
              <div>
                <span>CLIENT MANAGEMENT</span>
                <h2>{editingId ? "Edit Client" : "Add New Client"}</h2>
                <p>Enter the company and contact details below.</p>
              </div>
              <button className="clients-close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="clients-form-grid">
                <div className="clients-field">
                  <label>Client Company Name <b>*</b></label>
                  <input
                    name="companyName"
                    value={form.companyName}
                    onChange={handleChange}
                    placeholder="Enter company name"
                  />
                </div>

                <div className="clients-field">
                  <label>Organization Name <b>*</b></label>
                  <input
                    name="organization"
                    value={form.organization}
                    onChange={handleChange}
                    placeholder="Enter registered organization"
                  />
                </div>

                <div className="clients-field">
                  <label>Contact Person <b>*</b></label>
                  <input
                    name="contactPerson"
                    value={form.contactPerson}
                    onChange={handleChange}
                    placeholder="Enter contact person"
                  />
                </div>

                <div className="clients-field">
                  <label>Email Address <b>*</b></label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="name@company.com"
                  />
                </div>

                <div className="clients-field">
                  <label>Phone Number <b>*</b></label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="clients-field">
                  <label>Website</label>
                  <input
                    name="website"
                    value={form.website}
                    onChange={handleChange}
                    placeholder="www.company.com"
                  />
                </div>

                <div className="clients-field">
                  <label>ManjalKaru Product</label>
                  <input
                    name="product"
                    value={form.product}
                    onChange={handleChange}
                    placeholder="Enter product name"
                  />
                </div>

                <div className="clients-field">
                  <label>Client Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>

                <div className="clients-field clients-field-full">
                  <label>Company Address</label>
                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Enter company address"
                    rows="3"
                  />
                </div>
              </div>

              {error && <div className="clients-form-error">{error}</div>}

              <div className="clients-modal-footer">
                <button
                  type="button"
                  className="clients-secondary-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="clients-primary-btn">
                  {editingId ? "Save Changes" : "Create Client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedClient && (
        <div
          className="clients-modal-backdrop"
          onMouseDown={() => setSelectedClient(null)}
        >
          <div
            className="clients-detail-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="clients-modal-header">
              <div>
                <span>CLIENT DETAILS</span>
                <h2>{selectedClient.companyName}</h2>
                <p>{selectedClient.id}</p>
              </div>
              <button
                className="clients-close-btn"
                onClick={() => setSelectedClient(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="clients-detail-status">
              <span className={`clients-status ${getStatusClass(selectedClient.status)}`}>
                {selectedClient.status}
              </span>
            </div>

            <div className="clients-detail-list">
              <div>
                <Building2 size={18} />
                <section>
                  <small>Organization</small>
                  <strong>{selectedClient.organization}</strong>
                </section>
              </div>
              <div>
                <Users size={18} />
                <section>
                  <small>Contact Person</small>
                  <strong>{selectedClient.contactPerson}</strong>
                </section>
              </div>
              <div>
                <Mail size={18} />
                <section>
                  <small>Email</small>
                  <strong>{selectedClient.email}</strong>
                </section>
              </div>
              <div>
                <Phone size={18} />
                <section>
                  <small>Phone</small>
                  <strong>{selectedClient.phone}</strong>
                </section>
              </div>
              <div>
                <Globe size={18} />
                <section>
                  <small>Website</small>
                  <strong>{selectedClient.website || "Not provided"}</strong>
                </section>
              </div>
              <div>
                <Package size={18} />
                <section>
                  <small>ManjalKaru Product</small>
                  <strong>{selectedClient.product || "Not assigned"}</strong>
                </section>
              </div>
              <div>
                <MapPin size={18} />
                <section>
                  <small>Address</small>
                  <strong>{selectedClient.address || "Not provided"}</strong>
                </section>
              </div>
            </div>

            <div className="clients-detail-actions">
              <button
                className="clients-secondary-btn"
                onClick={() => updateStatus(
                  selectedClient.id,
                  selectedClient.status === "Active" ? "Inactive" : "Active"
                )}
              >
                {selectedClient.status === "Active" ? "Deactivate" : "Activate"}
              </button>
              <button
                className="clients-primary-btn"
                onClick={() => openEditModal(selectedClient)}
              >
                <Pencil size={16} />
                Edit Client
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Clients;
