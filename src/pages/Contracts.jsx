
import React, { useMemo, useState } from "react";
import {
  Search,
  Plus,
  FileText,
  FileCheck,
  Clock,
  AlertTriangle,
  X,
  Eye,
  Pencil,
  Trash2,
  Building2,
  CalendarDays,
  IndianRupee,
  Tag,
  Paperclip,
  ShieldCheck,
} from "lucide-react";
import "./Contracts.css";

const emptyForm = {
  title: "",
  client: "",
  type: "Software License",
  value: "",
  startDate: "",
  endDate: "",
  renewalDate: "",
  status: "Draft",
  documentReference: "",
  notes: "",
};

const contractTypes = [
  "Software License",
  "Development Agreement",
  "Maintenance Agreement",
  "Service Agreement",
  "NDA",
  "Other",
];

const contractStatuses = [
  "Draft",
  "Active",
  "Expiring Soon",
  "Expired",
  "Terminated",
];

function Contracts() {
  const [contracts, setContracts] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [selectedContract, setSelectedContract] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const today = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => ({
    total: contracts.length,
    active: contracts.filter((item) => item.status === "Active").length,
    expiring: contracts.filter((item) => item.status === "Expiring Soon").length,
    expired: contracts.filter((item) => item.status === "Expired").length,
    totalValue: contracts
      .filter((item) => !["Draft", "Terminated"].includes(item.status))
      .reduce((sum, item) => sum + Number(item.value || 0), 0),
  }), [contracts]);

  const filteredContracts = useMemo(() => {
    const term = search.toLowerCase().trim();

    return contracts.filter((contract) => {
      const matchesSearch = [
        contract.id,
        contract.title,
        contract.client,
        contract.type,
        contract.documentReference,
      ].some((value) => value.toLowerCase().includes(term));

      const matchesStatus =
        statusFilter === "All" || contract.status === statusFilter;

      const matchesType =
        typeFilter === "All" || contract.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [contracts, search, statusFilter, typeFilter]);

  const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (value) => {
    if (!value) return "—";
    return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN");
  };

  const getStatusClass = (status) => {
    const classes = {
      Draft: "contracts-status-draft",
      Active: "contracts-status-active",
      "Expiring Soon": "contracts-status-expiring",
      Expired: "contracts-status-expired",
      Terminated: "contracts-status-terminated",
    };

    return classes[status] || "";
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (contract) => {
    setEditingId(contract.id);
    setForm({
      title: contract.title,
      client: contract.client,
      type: contract.type,
      value: String(contract.value),
      startDate: contract.startDate,
      endDate: contract.endDate,
      renewalDate: contract.renewalDate,
      status: contract.status,
      documentReference: contract.documentReference,
      notes: contract.notes,
    });
    setSelectedContract(null);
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

    if (
      !form.title.trim() ||
      !form.client.trim() ||
      form.value === "" ||
      !form.startDate ||
      !form.endDate
    ) {
      setError("Please fill all required fields.");
      return;
    }

    if (Number(form.value) < 0 || !Number.isFinite(Number(form.value))) {
      setError("Please enter a valid contract value.");
      return;
    }

    if (form.endDate < form.startDate) {
      setError("End date cannot be earlier than the start date.");
      return;
    }

    if (
      form.renewalDate &&
      form.renewalDate < form.startDate
    ) {
      setError("Renewal date cannot be earlier than the start date.");
      return;
    }

    const contractValue = Number(form.value);

    if (editingId) {
      setContracts((previous) =>
        previous.map((contract) =>
          contract.id === editingId
            ? { ...form, id: editingId, value: contractValue }
            : contract
        )
      );
    } else {
      setContracts((previous) => [
        ...previous,
        {
          ...form,
          id: `CTR-${Date.now().toString().slice(-6)}`,
          value: contractValue,
          createdAt: new Date().toLocaleDateString("en-IN"),
        },
      ]);
    }

    closeModal();
  };

  const deleteContract = (id) => {
    if (!window.confirm("Are you sure you want to delete this contract?")) {
      return;
    }

    setContracts((previous) =>
      previous.filter((contract) => contract.id !== id)
    );
    setSelectedContract(null);
  };

  const updateContractStatus = (id, status) => {
    setContracts((previous) =>
      previous.map((contract) =>
        contract.id === id ? { ...contract, status } : contract
      )
    );

    setSelectedContract((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );
  };

  return (
    <div className="contracts-page">
      <div className="contracts-heading">
        <div>
          <span className="contracts-eyebrow">BUSINESS MANAGEMENT</span>
          <h1>Contracts & Agreements</h1>
          <p>Manage client contracts, agreements and renewal schedules.</p>
        </div>

        <button className="contracts-primary-btn" onClick={openAddModal}>
          <Plus size={18} />
          Add Contract
        </button>
      </div>

      <div className="contracts-stats">
        <div className="contracts-stat-card">
          <div className="contracts-stat-icon contracts-icon-total">
            <FileText size={21} />
          </div>
          <div>
            <span>Total Contracts</span>
            <h2>{stats.total}</h2>
          </div>
        </div>

        <div className="contracts-stat-card">
          <div className="contracts-stat-icon contracts-icon-active">
            <FileCheck size={21} />
          </div>
          <div>
            <span>Active Contracts</span>
            <h2>{stats.active}</h2>
          </div>
        </div>

        <div className="contracts-stat-card">
          <div className="contracts-stat-icon contracts-icon-expiring">
            <Clock size={21} />
          </div>
          <div>
            <span>Expiring Soon</span>
            <h2>{stats.expiring}</h2>
          </div>
        </div>

        <div className="contracts-stat-card">
          <div className="contracts-stat-icon contracts-icon-expired">
            <AlertTriangle size={21} />
          </div>
          <div>
            <span>Expired</span>
            <h2>{stats.expired}</h2>
          </div>
        </div>
      </div>

      <div className="contracts-value-card">
        <div>
          <span>CONTRACT VALUE</span>
          <h2>{formatCurrency(stats.totalValue)}</h2>
          <p>Total value of non-draft, non-terminated contracts</p>
        </div>
        <div className="contracts-value-icon">
          <IndianRupee size={25} />
        </div>
      </div>

      <div className="contracts-content-card">
        <div className="contracts-toolbar">
          <div className="contracts-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search contract, client or contract ID..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="contracts-filters">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Status</option>
              {contractStatuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="All">All Types</option>
              {contractTypes.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="contracts-table-wrap">
          <table className="contracts-table">
            <thead>
              <tr>
                <th>CONTRACT</th>
                <th>CLIENT</th>
                <th>TYPE</th>
                <th>CONTRACT VALUE</th>
                <th>START DATE</th>
                <th>END DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredContracts.length > 0 ? (
                filteredContracts.map((contract) => (
                  <tr key={contract.id}>
                    <td>
                      <div className="contracts-name-cell">
                        <div className="contracts-name-icon">
                          <FileText size={17} />
                        </div>
                        <div>
                          <strong>{contract.title}</strong>
                          <small>{contract.id}</small>
                        </div>
                      </div>
                    </td>

                    <td>{contract.client}</td>
                    <td>{contract.type}</td>
                    <td><strong>{formatCurrency(contract.value)}</strong></td>
                    <td>{formatDate(contract.startDate)}</td>
                    <td>{formatDate(contract.endDate)}</td>
                    <td>
                      <span className={`contracts-status ${getStatusClass(contract.status)}`}>
                        {contract.status}
                      </span>
                    </td>
                    <td>
                      <div className="contracts-actions">
                        <button
                          title="View"
                          onClick={() => setSelectedContract(contract)}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          title="Edit"
                          onClick={() => openEditModal(contract)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          title="Delete"
                          className="contracts-delete-action"
                          onClick={() => deleteContract(contract.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8">
                    <div className="contracts-empty">
                      <div className="contracts-empty-icon">
                        <FileText size={28} />
                      </div>
                      <h3>
                        {search || statusFilter !== "All" || typeFilter !== "All"
                          ? "No matching contracts"
                          : "No contracts added yet"}
                      </h3>
                      <p>
                        {search || statusFilter !== "All" || typeFilter !== "All"
                          ? "Try changing your search or filters."
                          : "Add your first client agreement to get started."}
                      </p>
                      {!search && statusFilter === "All" && typeFilter === "All" && (
                        <button className="contracts-primary-btn" onClick={openAddModal}>
                          <Plus size={17} />
                          Add First Contract
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="contracts-footer">
          Showing {filteredContracts.length} of {contracts.length} contracts
        </div>
      </div>

      {showModal && (
        <div className="contracts-modal-backdrop" onMouseDown={closeModal}>
          <div
            className="contracts-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="contracts-modal-header">
              <div>
                <span>CONTRACT MANAGEMENT</span>
                <h2>{editingId ? "Edit Contract" : "Add New Contract"}</h2>
                <p>Enter contract details and important dates.</p>
              </div>
              <button className="contracts-close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="contracts-form-grid">
                <div className="contracts-field">
                  <label>Contract Title <b>*</b></label>
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="Enter contract title"
                  />
                </div>

                <div className="contracts-field">
                  <label>Client Company <b>*</b></label>
                  <input
                    name="client"
                    value={form.client}
                    onChange={handleChange}
                    placeholder="Enter client company"
                  />
                </div>

                <div className="contracts-field">
                  <label>Contract Type</label>
                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                  >
                    {contractTypes.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="contracts-field">
                  <label>Contract Value (₹) <b>*</b></label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="value"
                    value={form.value}
                    onChange={handleChange}
                    placeholder="Enter contract value"
                  />
                </div>

                <div className="contracts-field">
                  <label>Start Date <b>*</b></label>
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="contracts-field">
                  <label>End Date <b>*</b></label>
                  <input
                    type="date"
                    min={form.startDate || undefined}
                    name="endDate"
                    value={form.endDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="contracts-field">
                  <label>Renewal Date</label>
                  <input
                    type="date"
                    min={form.startDate || undefined}
                    name="renewalDate"
                    value={form.renewalDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="contracts-field">
                  <label>Contract Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {contractStatuses.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="contracts-field contracts-field-full">
                  <label>Document Reference / File Name</label>
                  <input
                    name="documentReference"
                    value={form.documentReference}
                    onChange={handleChange}
                    placeholder="e.g. SEYAL-Service-Agreement-2026.pdf"
                  />
                  <small className="contracts-field-hint">
                    Enter a document name or reference. File upload will be added later.
                  </small>
                </div>

                <div className="contracts-field contracts-field-full">
                  <label>Notes</label>
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Add contract terms, renewal details or notes..."
                  />
                </div>
              </div>

              {error && <div className="contracts-form-error">{error}</div>}

              <div className="contracts-modal-footer">
                <button
                  type="button"
                  className="contracts-secondary-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="contracts-primary-btn">
                  {editingId ? "Save Changes" : "Create Contract"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedContract && (
        <div
          className="contracts-modal-backdrop"
          onMouseDown={() => setSelectedContract(null)}
        >
          <div
            className="contracts-detail-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="contracts-modal-header">
              <div>
                <span>CONTRACT DETAILS</span>
                <h2>{selectedContract.title}</h2>
                <p>{selectedContract.id}</p>
              </div>
              <button
                className="contracts-close-btn"
                onClick={() => setSelectedContract(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="contracts-detail-status">
              <span className={`contracts-status ${getStatusClass(selectedContract.status)}`}>
                {selectedContract.status}
              </span>
            </div>

            <div className="contracts-detail-list">
              <div>
                <Building2 size={18} />
                <section><small>Client Company</small><strong>{selectedContract.client}</strong></section>
              </div>
              <div>
                <Tag size={18} />
                <section><small>Contract Type</small><strong>{selectedContract.type}</strong></section>
              </div>
              <div>
                <IndianRupee size={18} />
                <section><small>Contract Value</small><strong>{formatCurrency(selectedContract.value)}</strong></section>
              </div>
              <div>
                <CalendarDays size={18} />
                <section><small>Start Date</small><strong>{formatDate(selectedContract.startDate)}</strong></section>
              </div>
              <div>
                <CalendarDays size={18} />
                <section><small>End Date</small><strong>{formatDate(selectedContract.endDate)}</strong></section>
              </div>
              <div>
                <CalendarDays size={18} />
                <section><small>Renewal Date</small><strong>{formatDate(selectedContract.renewalDate)}</strong></section>
              </div>
              <div>
                <Paperclip size={18} />
                <section>
                  <small>Document Reference</small>
                  <strong>{selectedContract.documentReference || "Not provided"}</strong>
                </section>
              </div>
              <div>
                <FileText size={18} />
                <section><small>Notes</small><strong>{selectedContract.notes || "No notes added"}</strong></section>
              </div>
            </div>

            <div className="contracts-detail-status-control">
              <label>Update Contract Status</label>
              <select
                value={selectedContract.status}
                onChange={(event) =>
                  updateContractStatus(selectedContract.id, event.target.value)
                }
              >
                {contractStatuses.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="contracts-detail-actions">
              <button
                className="contracts-secondary-btn"
                onClick={() => openEditModal(selectedContract)}
              >
                <Pencil size={16} />
                Edit Contract
              </button>
              <button
                className="contracts-primary-btn"
                onClick={() => setSelectedContract(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Contracts;
