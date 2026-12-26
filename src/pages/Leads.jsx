
import React, { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Users,
  UserPlus,
  PhoneCall,
  Trophy,
  X,
  Eye,
  Pencil,
  Trash2,
  Mail,
  Phone,
  Building2,
  CalendarDays,
  Package,
  MapPin,
  IndianRupee,
  MessageSquare,
  Globe,
  UserCheck,
} from "lucide-react";
import "./Leads.css";

const emptyForm = {
  company: "",
  contactPerson: "",
  email: "",
  phone: "",
  location: "",
  source: "Website",
  product: "",
  estimatedValue: "",
  status: "New",
  followUpDate: "",
  notes: "",
};

const leadStatuses = [
  "New",
  "Contacted",
  "Qualified",
  "Proposal",
  "Won",
  "Lost",
];

function Leads() {
  const [leads, setLeads] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const stats = useMemo(() => {
    const activeLeads = leads.filter(
      (lead) => !["Won", "Lost"].includes(lead.status)
    );

    return {
      total: leads.length,
      newLeads: leads.filter((lead) => lead.status === "New").length,
      active: activeLeads.length,
      won: leads.filter((lead) => lead.status === "Won").length,
      pipeline: activeLeads.reduce(
        (sum, lead) => sum + Number(lead.estimatedValue || 0),
        0
      ),
    };
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const term = search.toLowerCase().trim();

    return leads.filter((lead) => {
      const matchesSearch = [
        lead.id,
        lead.company,
        lead.contactPerson,
        lead.email,
        lead.phone,
        lead.product,
        lead.location,
      ].some((value) => value.toLowerCase().includes(term));

      const matchesStatus =
        statusFilter === "All" || lead.status === statusFilter;

      const matchesSource =
        sourceFilter === "All" || lead.source === sourceFilter;

      return matchesSearch && matchesStatus && matchesSource;
    });
  }, [leads, search, statusFilter, sourceFilter]);

  const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (date) => {
    if (!date) return "Not scheduled";
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN");
  };

  const getStatusClass = (status) => {
    const classes = {
      New: "leads-status-new",
      Contacted: "leads-status-contacted",
      Qualified: "leads-status-qualified",
      Proposal: "leads-status-proposal",
      Won: "leads-status-won",
      Lost: "leads-status-lost",
    };

    return classes[status] || "";
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (lead) => {
    setEditingId(lead.id);
    setForm({
      company: lead.company,
      contactPerson: lead.contactPerson,
      email: lead.email,
      phone: lead.phone,
      location: lead.location,
      source: lead.source,
      product: lead.product,
      estimatedValue: String(lead.estimatedValue ?? ""),
      status: lead.status,
      followUpDate: lead.followUpDate,
      notes: lead.notes,
    });
    setSelectedLead(null);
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
      !form.company.trim() ||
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

    const duplicateEmail = leads.some(
      (lead) =>
        lead.email.toLowerCase() === form.email.trim().toLowerCase() &&
        lead.id !== editingId
    );

    if (duplicateEmail) {
      setError("A lead with this email address already exists.");
      return;
    }

    const estimatedValue =
      form.estimatedValue === "" ? 0 : Number(form.estimatedValue);

    if (!Number.isFinite(estimatedValue) || estimatedValue < 0) {
      setError("Please enter a valid estimated deal value.");
      return;
    }

    if (editingId) {
      setLeads((previous) =>
        previous.map((lead) =>
          lead.id === editingId
            ? { ...form, id: editingId, estimatedValue }
            : lead
        )
      );
    } else {
      setLeads((previous) => [
        ...previous,
        {
          ...form,
          id: `LD-${Date.now().toString().slice(-6)}`,
          estimatedValue,
          createdAt: new Date().toLocaleDateString("en-IN"),
        },
      ]);
    }

    closeModal();
  };

  const updateLeadStatus = (id, status) => {
    setLeads((previous) =>
      previous.map((lead) =>
        lead.id === id ? { ...lead, status } : lead
      )
    );

    setSelectedLead((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );
  };

  const deleteLead = (id) => {
    if (!window.confirm("Are you sure you want to delete this lead?")) {
      return;
    }

    setLeads((previous) => previous.filter((lead) => lead.id !== id));
    setSelectedLead(null);
  };

  return (
    <div className="leads-page">
      <div className="leads-heading">
        <div>
          <span className="leads-eyebrow">BUSINESS MANAGEMENT</span>
          <h1>Leads & Enquiries</h1>
          <p>Manage potential clients, enquiries and sales opportunities.</p>
        </div>

        <button className="leads-primary-btn" onClick={openAddModal}>
          <Plus size={18} />
          Add New Lead
        </button>
      </div>

      <div className="leads-stats">
        <div className="leads-stat-card">
          <div className="leads-stat-icon leads-icon-total">
            <Users size={21} />
          </div>
          <div>
            <span>Total Leads</span>
            <h2>{stats.total}</h2>
          </div>
        </div>

        <div className="leads-stat-card">
          <div className="leads-stat-icon leads-icon-new">
            <UserPlus size={21} />
          </div>
          <div>
            <span>New Leads</span>
            <h2>{stats.newLeads}</h2>
          </div>
        </div>

        <div className="leads-stat-card">
          <div className="leads-stat-icon leads-icon-active">
            <PhoneCall size={21} />
          </div>
          <div>
            <span>Active Opportunities</span>
            <h2>{stats.active}</h2>
          </div>
        </div>

        <div className="leads-stat-card">
          <div className="leads-stat-icon leads-icon-won">
            <Trophy size={21} />
          </div>
          <div>
            <span>Won Leads</span>
            <h2>{stats.won}</h2>
          </div>
        </div>
      </div>

      <div className="leads-pipeline-card">
        <div>
          <span>ACTIVE SALES PIPELINE VALUE</span>
          <h2>{formatCurrency(stats.pipeline)}</h2>
          <p>Estimated value of leads not yet marked Won or Lost</p>
        </div>
        <div className="leads-pipeline-icon">
          <IndianRupee size={25} />
        </div>
      </div>

      <div className="leads-content-card">
        <div className="leads-toolbar">
          <div className="leads-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search company, contact, email or product..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="leads-filters">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Status</option>
              {leadStatuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>

            <select
              value={sourceFilter}
              onChange={(event) => setSourceFilter(event.target.value)}
            >
              <option value="All">All Sources</option>
              <option value="Website">Website</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Referral">Referral</option>
              <option value="Social Media">Social Media</option>
              <option value="Direct">Direct</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div className="leads-table-wrap">
          <table className="leads-table">
            <thead>
              <tr>
                <th>LEAD</th>
                <th>CONTACT</th>
                <th>PRODUCT</th>
                <th>SOURCE</th>
                <th>DEAL VALUE</th>
                <th>FOLLOW-UP</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredLeads.length > 0 ? (
                filteredLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <div className="leads-company-cell">
                        <div className="leads-company-avatar">
                          {lead.company.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong>{lead.company}</strong>
                          <small>{lead.id}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="leads-contact-cell">
                        <strong>{lead.contactPerson}</strong>
                        <small>{lead.email}</small>
                      </div>
                    </td>

                    <td>{lead.product || "—"}</td>
                    <td>{lead.source}</td>
                    <td><strong>{formatCurrency(lead.estimatedValue)}</strong></td>
                    <td>{formatDate(lead.followUpDate)}</td>
                    <td>
                      <span className={`leads-status ${getStatusClass(lead.status)}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td>
                      <div className="leads-actions">
                        <button title="View" onClick={() => setSelectedLead(lead)}>
                          <Eye size={16} />
                        </button>
                        <button title="Edit" onClick={() => openEditModal(lead)}>
                          <Pencil size={16} />
                        </button>
                        <button
                          title="Delete"
                          className="leads-delete-action"
                          onClick={() => deleteLead(lead.id)}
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
                    <div className="leads-empty">
                      <div className="leads-empty-icon">
                        <Users size={28} />
                      </div>
                      <h3>
                        {search || statusFilter !== "All" || sourceFilter !== "All"
                          ? "No matching leads"
                          : "No leads added yet"}
                      </h3>
                      <p>
                        {search || statusFilter !== "All" || sourceFilter !== "All"
                          ? "Try changing your search or filters."
                          : "Add your first enquiry to start building your sales pipeline."}
                      </p>
                      {!search && statusFilter === "All" && sourceFilter === "All" && (
                        <button className="leads-primary-btn" onClick={openAddModal}>
                          <Plus size={17} />
                          Add First Lead
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="leads-footer">
          Showing {filteredLeads.length} of {leads.length} leads
        </div>
      </div>

      {showModal && (
        <div className="leads-modal-backdrop" onMouseDown={closeModal}>
          <div
            className="leads-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="leads-modal-header">
              <div>
                <span>LEAD MANAGEMENT</span>
                <h2>{editingId ? "Edit Lead" : "Add New Lead"}</h2>
                <p>Enter the enquiry and potential client details.</p>
              </div>
              <button className="leads-close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="leads-form-grid">
                <div className="leads-field">
                  <label>Company Name <b>*</b></label>
                  <input
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                    placeholder="Enter company name"
                  />
                </div>

                <div className="leads-field">
                  <label>Contact Person <b>*</b></label>
                  <input
                    name="contactPerson"
                    value={form.contactPerson}
                    onChange={handleChange}
                    placeholder="Enter contact person"
                  />
                </div>

                <div className="leads-field">
                  <label>Email Address <b>*</b></label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="name@company.com"
                  />
                </div>

                <div className="leads-field">
                  <label>Phone Number <b>*</b></label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="leads-field">
                  <label>Location</label>
                  <input
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder="City / District"
                  />
                </div>

                <div className="leads-field">
                  <label>Enquiry Source</label>
                  <select
                    name="source"
                    value={form.source}
                    onChange={handleChange}
                  >
                    <option>Website</option>
                    <option>WhatsApp</option>
                    <option>Referral</option>
                    <option>Social Media</option>
                    <option>Direct</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="leads-field">
                  <label>Interested Product</label>
                  <input
                    name="product"
                    value={form.product}
                    onChange={handleChange}
                    placeholder="Enter interested product"
                  />
                </div>

                <div className="leads-field">
                  <label>Estimated Deal Value (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="estimatedValue"
                    value={form.estimatedValue}
                    onChange={handleChange}
                    placeholder="Enter estimated value"
                  />
                </div>

                <div className="leads-field">
                  <label>Lead Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {leadStatuses.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="leads-field">
                  <label>Next Follow-up Date</label>
                  <input
                    type="date"
                    name="followUpDate"
                    value={form.followUpDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="leads-field leads-field-full">
                  <label>Enquiry Notes</label>
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Add enquiry details, requirements or discussion notes..."
                  />
                </div>
              </div>

              {error && <div className="leads-form-error">{error}</div>}

              <div className="leads-modal-footer">
                <button
                  type="button"
                  className="leads-secondary-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="leads-primary-btn">
                  {editingId ? "Save Changes" : "Create Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedLead && (
        <div
          className="leads-modal-backdrop"
          onMouseDown={() => setSelectedLead(null)}
        >
          <div
            className="leads-detail-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="leads-modal-header">
              <div>
                <span>LEAD DETAILS</span>
                <h2>{selectedLead.company}</h2>
                <p>{selectedLead.id}</p>
              </div>
              <button
                className="leads-close-btn"
                onClick={() => setSelectedLead(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="leads-detail-status">
              <span className={`leads-status ${getStatusClass(selectedLead.status)}`}>
                {selectedLead.status}
              </span>
            </div>

            <div className="leads-detail-list">
              <div>
                <Building2 size={18} />
                <section><small>Company</small><strong>{selectedLead.company}</strong></section>
              </div>
              <div>
                <UserCheck size={18} />
                <section><small>Contact Person</small><strong>{selectedLead.contactPerson}</strong></section>
              </div>
              <div>
                <Mail size={18} />
                <section><small>Email</small><strong>{selectedLead.email}</strong></section>
              </div>
              <div>
                <Phone size={18} />
                <section><small>Phone</small><strong>{selectedLead.phone}</strong></section>
              </div>
              <div>
                <MapPin size={18} />
                <section><small>Location</small><strong>{selectedLead.location || "Not provided"}</strong></section>
              </div>
              <div>
                <Globe size={18} />
                <section><small>Source</small><strong>{selectedLead.source}</strong></section>
              </div>
              <div>
                <Package size={18} />
                <section><small>Interested Product</small><strong>{selectedLead.product || "Not specified"}</strong></section>
              </div>
              <div>
                <IndianRupee size={18} />
                <section><small>Estimated Deal Value</small><strong>{formatCurrency(selectedLead.estimatedValue)}</strong></section>
              </div>
              <div>
                <CalendarDays size={18} />
                <section><small>Next Follow-up</small><strong>{formatDate(selectedLead.followUpDate)}</strong></section>
              </div>
              <div>
                <MessageSquare size={18} />
                <section><small>Notes</small><strong>{selectedLead.notes || "No notes added"}</strong></section>
              </div>
            </div>

            <div className="leads-detail-status-control">
              <label>Update Lead Status</label>
              <select
                value={selectedLead.status}
                onChange={(event) =>
                  updateLeadStatus(selectedLead.id, event.target.value)
                }
              >
                {leadStatuses.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="leads-detail-actions">
              <button
                className="leads-secondary-btn"
                onClick={() => openEditModal(selectedLead)}
              >
                <Pencil size={16} />
                Edit Lead
              </button>
              <button
                className="leads-primary-btn"
                onClick={() => setSelectedLead(null)}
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

export default Leads;
