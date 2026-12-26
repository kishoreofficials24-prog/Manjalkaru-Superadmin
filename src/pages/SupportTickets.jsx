import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Ticket,
  Clock3,
  CheckCircle2,
  Eye,
  Pencil,
  Trash2,
  X,
  MessageSquare,
  CalendarDays,
  UserRound,
  Building2,
  Send,
  Check,
} from "lucide-react";
import "./SupportTickets.css";

const categories = [
  "Technical Issue",
  "Bug Report",
  "Account Request",
  "Billing & Payment",
  "Feature Request",
  "How To",
  "Service Outage",
  "Other",
];
const priorities = ["Low", "Medium", "High", "Critical"];
const statuses = ["Pending", "Solved"];

const emptyForm = {
  subject: "",
  client: "",
  product: "",
  category: "Technical Issue",
  priority: "Medium",
  status: "Pending",
  reportedBy: "Mail Reviewer",
  assignedTo: "Super Admin",
  createdDate: new Date().toISOString().slice(0, 10),
  dueDate: "",
  description: "",
  resolution: "",
};

const formatDate = (value) => {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const normalizeKey = (value) =>
  (value || "").trim().toLowerCase().replace(/\s+/g, " ");

const generateTicketNo = (count) =>
  `MK-TKT-${String(count + 1).padStart(3, "0")}`;

const deduplicateTickets = (list) => {
  const seenKeys = new Set();
  const seenNumbers = new Set();

  return list.filter((item) => {
    const ticketNo = normalizeKey(item.ticketNo);
    const contentKey = `${normalizeKey(item.client)}|${normalizeKey(item.product)}|${normalizeKey(item.subject)}`;

    if (ticketNo && seenNumbers.has(ticketNo)) return false;
    if (seenKeys.has(contentKey)) return false;

    if (ticketNo) seenNumbers.add(ticketNo);
    seenKeys.add(contentKey);
    return true;
  });
};

const deduplicateComments = (comments = []) => {
  const seen = new Set();
  return comments.filter((comment) => {
    const key = `${normalizeKey(comment.author)}|${comment.date || ""}|${normalizeKey(comment.message)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

function SupportTickets({ productOptions = [] }) {
  const [tickets, setTickets] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const [viewTicket, setViewTicket] = useState(null);
  const [commentText, setCommentText] = useState("");

  const availableProducts = useMemo(() => {
    const seen = new Set();
    return productOptions.filter((name) => {
      const clean = (name || "").trim();
      const key = normalizeKey(clean);
      if (!clean || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [productOptions]);

  const summary = useMemo(
    () => ({
      total: tickets.length,
      pending: tickets.filter((item) => item.status === "Pending").length,
      solved: tickets.filter((item) => item.status === "Solved").length,
    }),
    [tickets]
  );

  const filteredTickets = useMemo(() => {
    const query = normalizeKey(search);

    return deduplicateTickets(tickets).filter((ticket) => {
      const matchesSearch =
        !query ||
        [
          ticket.ticketNo,
          ticket.subject,
          ticket.client,
          ticket.product,
          ticket.reportedBy,
          ticket.category,
        ].some((value) => normalizeKey(value).includes(query));

      return (
        matchesSearch &&
        (statusFilter === "All" || ticket.status === statusFilter) &&
        (priorityFilter === "All" || ticket.priority === priorityFilter) &&
        (categoryFilter === "All" || ticket.category === categoryFilter)
      );
    });
  }, [tickets, search, statusFilter, priorityFilter, categoryFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      createdDate: new Date().toISOString().slice(0, 10),
    });
    setError("");
    setShowModal(true);
  };

  const openEditModal = (ticket) => {
    setEditingId(ticket.id);
    setForm({
      subject: ticket.subject,
      client: ticket.client,
      product: ticket.product,
      category: ticket.category,
      priority: ticket.priority,
      status: ticket.status,
      reportedBy: ticket.reportedBy || "Mail Reviewer",
      assignedTo: ticket.assignedTo || "Super Admin",
      createdDate: ticket.createdDate,
      dueDate: ticket.dueDate,
      description: ticket.description,
      resolution: ticket.resolution || "",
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

  const saveTicket = (event) => {
    event.preventDefault();

    if (
      !form.subject.trim() ||
      !form.client.trim() ||
      !form.product.trim() ||
      !form.createdDate ||
      !form.description.trim()
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (form.status === "Solved" && !form.resolution.trim()) {
      setError("Enter Super Admin resolution notes to mark as Solved.");
      return;
    }

    const ticketData = {
      ...form,
      subject: form.subject.trim(),
      client: form.client.trim(),
      product: form.product.trim(),
      description: form.description.trim(),
      resolution: form.resolution.trim(),
    };

    if (editingId) {
      setTickets((previous) =>
        deduplicateTickets(
          previous.map((ticket) =>
            ticket.id === editingId ? { ...ticket, ...ticketData } : ticket
          )
        )
      );
      setViewTicket((previous) =>
        previous?.id === editingId ? { ...previous, ...ticketData } : previous
      );
    } else {
      setTickets((previous) =>
        deduplicateTickets([
          {
            ...ticketData,
            id: Date.now(),
            ticketNo: generateTicketNo(previous.length),
            comments: [],
          },
          ...previous,
        ])
      );
    }

    closeModal();
  };

  const toggleSolvedStatus = (ticket) => {
    const nextStatus = ticket.status === "Solved" ? "Pending" : "Solved";
    let nextResolution = ticket.resolution || "";

    if (nextStatus === "Solved" && !nextResolution.trim()) {
      const note = window.prompt("Super Admin resolution note:");
      if (!note?.trim()) return;
      nextResolution = note.trim();
    }

    const updated = { ...ticket, status: nextStatus, resolution: nextResolution };
    setTickets((previous) =>
      deduplicateTickets(
        previous.map((item) => (item.id === ticket.id ? updated : item))
      )
    );
    setViewTicket((previous) => (previous?.id === ticket.id ? updated : previous));
  };

  const deleteTicket = (ticket) => {
    if (!window.confirm(`Delete ticket ${ticket.ticketNo}?`)) return;
    setTickets((previous) => previous.filter((item) => item.id !== ticket.id));
    if (viewTicket?.id === ticket.id) setViewTicket(null);
  };

  const addComment = (event) => {
    event.preventDefault();
    if (!viewTicket || !commentText.trim()) return;

    const comment = {
      id: Date.now(),
      author: "Super Admin",
      date: new Date().toISOString().slice(0, 10),
      message: commentText.trim(),
    };

    const nextComments = deduplicateComments([
      ...(viewTicket.comments || []),
      comment,
    ]);
    const updated = { ...viewTicket, comments: nextComments };

    setTickets((previous) =>
      previous.map((item) => (item.id === viewTicket.id ? updated : item))
    );
    setViewTicket(updated);
    setCommentText("");
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setPriorityFilter("All");
    setCategoryFilter("All");
  };

  const activeComments = deduplicateComments(viewTicket?.comments || []);

  return (
    <div className="support-page">
      <div className="support-heading">
        <div>
          <span className="support-eyebrow">MANUAL MAIL ESCALATION</span>
          <h1>Support & Tickets</h1>
          <p>Manual mail review notes escalated to Super Admin with Solved / Pending updates.</p>
        </div>

        <button type="button" className="support-primary-btn" onClick={openAddModal}>
          <Plus size={18} /> Updates
        </button>
      </div>

      <div className="support-stats">
        <div className="support-stat-card">
          <div className="support-stat-icon neutral"><Ticket size={20} /></div>
          <div><span>Total</span><h2>{summary.total}</h2></div>
        </div>
        <div className="support-stat-card">
          <div className="support-stat-icon orange"><Clock3 size={20} /></div>
          <div><span>Pending</span><h2>{summary.pending}</h2></div>
        </div>
        <div className="support-stat-card">
          <div className="support-stat-icon green"><CheckCircle2 size={20} /></div>
          <div><span>Solved</span><h2>{summary.solved}</h2></div>
        </div>
      </div>

      <div className="support-toolbar">
        <div className="support-search">
          <Search size={18} />
          <input
            placeholder="Search ticket, client, subject or reviewer..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {statuses.map((status) => <option key={status}>{status}</option>)}
        </select>

        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
          <option value="All">All Priorities</option>
          {priorities.map((priority) => <option key={priority}>{priority}</option>)}
        </select>

        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="All">All Categories</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>

        <button className="support-reset-btn" onClick={resetFilters}>Reset</button>
      </div>

      <div className="support-table-card">
        <div className="support-list-heading">
          <div>
            <h3>Ticket Register</h3>
            <p>{filteredTickets.length} records</p>
          </div>
        </div>

        <div className="support-table-wrap">
          <table className="support-table">
            <thead>
              <tr>
                <th>TICKET</th>
                <th>CLIENT / PRODUCT</th>
                <th>REPORTED BY</th>
                <th>PRIORITY</th>
                <th>CREATED</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.length ? (
                filteredTickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <strong className="support-ticket-no">{ticket.ticketNo}</strong>
                      <span>{ticket.subject}</span>
                    </td>
                    <td>
                      <strong>{ticket.client}</strong>
                      <span>{ticket.product}</span>
                    </td>
                    <td>{ticket.reportedBy}</td>
                    <td>
                      <span className={`support-priority ${ticket.priority.toLowerCase()}`}>
                        {ticket.priority}
                      </span>
                    </td>
                    <td>{formatDate(ticket.createdDate)}</td>
                    <td>
                      <span className={`support-status ${ticket.status.toLowerCase()}`}>
                        {ticket.status}
                      </span>
                    </td>
                    <td>
                      <div className="support-actions">
                        <button title="View" onClick={() => setViewTicket(ticket)}><Eye size={16} /></button>
                        <button title="Edit note" onClick={() => openEditModal(ticket)}><Pencil size={16} /></button>
                        <button className="support-delete-action" title="Delete" onClick={() => deleteTicket(ticket)}>
                          <Trash2 size={16} />
                        </button>
                        <button
                          type="button"
                          className={`support-status-toggle ${ticket.status === "Solved" ? "is-solved" : "is-pending"}`}
                          onClick={() => toggleSolvedStatus(ticket)}
                        >
                          <Check size={14} />
                          {ticket.status === "Solved" ? "Pending" : "Solved"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="support-empty">
                    <Ticket size={32} />
                    <strong>No tickets found</strong>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="support-modal-overlay" onMouseDown={closeModal}>
          <div className="support-modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="support-modal-header">
              <div>
                <h2>{editingId ? "Update Manual Ticket Note" : "Add Manual Ticket"}</h2>
                <p>Record mail query note and Super Admin resolution.</p>
              </div>
              <button type="button" onClick={closeModal}><X size={20} /></button>
            </div>

            <form onSubmit={saveTicket}>
              <div className="support-form-grid">
                <label className="support-full-width">
                  Subject <span>*</span>
                  <input name="subject" value={form.subject} onChange={handleChange} required />
                </label>

                <label>
                  Client <span>*</span>
                  <input name="client" value={form.client} onChange={handleChange} required />
                </label>

                <label>
                  Product <span>*</span>
                  <select name="product" value={form.product} onChange={handleChange} required>
                    <option value="">
                      {availableProducts.length ? "Select product" : "No products available"}
                    </option>
                    {availableProducts.map((product) => (
                      <option key={product} value={product}>
                        {product}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Status
                  <select name="status" value={form.status} onChange={handleChange}>
                    {statuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                </label>

                <label>
                  Priority
                  <select name="priority" value={form.priority} onChange={handleChange}>
                    {priorities.map((priority) => <option key={priority}>{priority}</option>)}
                  </select>
                </label>

                <label className="support-full-width">
                  Mail Query Note <span>*</span>
                  <textarea name="description" value={form.description} onChange={handleChange} rows="3" required />
                </label>

                <label className="support-full-width">
                  Super Admin Resolution Note
                  <textarea name="resolution" value={form.resolution} onChange={handleChange} rows="3" />
                </label>
              </div>

              {error && <div className="support-form-error">{error}</div>}

              <div className="support-modal-footer">
                <button type="button" className="support-cancel-btn" onClick={closeModal}>Cancel</button>
                <button type="submit" className="support-primary-btn">
                  {editingId ? "Save" : "Add Ticket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewTicket && (
        <div className="support-modal-overlay" onMouseDown={() => setViewTicket(null)}>
          <div className="support-modal support-detail-modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="support-modal-header">
              <div>
                <span className="support-eyebrow">MANUAL TICKET</span>
                <h2>{viewTicket.ticketNo}</h2>
                <p>{viewTicket.subject}</p>
              </div>
              <button type="button" onClick={() => setViewTicket(null)}><X size={20} /></button>
            </div>

            <div className="support-detail-content">
              <div className="support-detail-grid">
                <div><Building2 size={16} /><span>Client</span><strong>{viewTicket.client}</strong></div>
                <div><Ticket size={16} /><span>Product</span><strong>{viewTicket.product}</strong></div>
                <div><UserRound size={16} /><span>Reported By</span><strong>{viewTicket.reportedBy}</strong></div>
                <div><MessageSquare size={16} /><span>Status</span><strong>{viewTicket.status}</strong></div>
                <div><CalendarDays size={16} /><span>Created</span><strong>{formatDate(viewTicket.createdDate)}</strong></div>
                <div><Clock3 size={16} /><span>Target</span><strong>{formatDate(viewTicket.dueDate)}</strong></div>
              </div>

              <div className="support-detail-section">
                <h3>Mail Query Note</h3>
                <p>{viewTicket.description}</p>
              </div>

              <div className="support-detail-section">
                <h3>Super Admin Resolution</h3>
                <p>{viewTicket.resolution || "Not solved yet."}</p>
              </div>

              <div className="support-comments-section">
                <h3>Internal Notes</h3>
                {activeComments.map((comment) => (
                  <div className="support-comment" key={comment.id}>
                    <div className="support-comment-avatar">{comment.author.charAt(0)}</div>
                    <div>
                      <div className="support-comment-meta">
                        <strong>{comment.author}</strong>
                        <span>{formatDate(comment.date)}</span>
                      </div>
                      <p>{comment.message}</p>
                    </div>
                  </div>
                ))}

                <form className="support-comment-form" onSubmit={addComment}>
                  <textarea
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add Super Admin / reviewer note..."
                    rows="2"
                  />
                  <button type="submit" className="support-primary-btn" disabled={!commentText.trim()}>
                    <Send size={15} /> Add Note
                  </button>
                </form>
              </div>
            </div>

            <div className="support-modal-footer">
              <button className="support-cancel-btn" onClick={() => setViewTicket(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SupportTickets;
