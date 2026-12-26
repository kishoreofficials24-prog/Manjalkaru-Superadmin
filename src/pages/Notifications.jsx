
import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Bell,
  Megaphone,
  AlertTriangle,
  CalendarDays,
  Send,
  Eye,
  Pencil,
  Trash2,
  X,
  Clock3,
  Users,
  Building2,
  Monitor,
  CheckCircle2,
  FileText,
  Filter,
} from "lucide-react";
import "./Notifications.css";

const today = new Date().toISOString().slice(0, 10);

const initialNotifications = [
  {
    id: 1,
    title: "Welcome to ManjalKaru",
    message: "Welcome to the ManjalKaru team. Let's build great products together.",
    category: "Announcement",
    audience: "All Employees",
    priority: "Important",
    status: "Published",
    createdDate: "2026-12-01",
    publishDate: "2026-12-01",
    expiryDate: "",
    createdBy: "Super Admin",
  },
  {
    id: 2,
    title: "Scheduled Product Maintenance",
    message: "SEYAL Payment Verification will undergo scheduled maintenance. Please plan your work accordingly.",
    category: "System Alert",
    audience: "All Clients",
    priority: "Urgent",
    status: "Published",
    createdDate: "2026-12-02",
    publishDate: "2026-12-02",
    expiryDate: "2026-12-10",
    createdBy: "Super Admin",
  },
  {
    id: 3,
    title: "December Team Meeting",
    message: "Monthly team review meeting. All team members are requested to attend.",
    category: "Reminder",
    audience: "All Employees",
    priority: "Normal",
    status: "Scheduled",
    createdDate: "2026-12-03",
    publishDate: "2026-12-08",
    expiryDate: "",
    createdBy: "Super Admin",
  },
  {
    id: 4,
    title: "New Feature Release",
    message: "New reporting features are now available in Business Management.",
    category: "Product Update",
    audience: "All Clients",
    priority: "Important",
    status: "Draft",
    createdDate: "2026-12-03",
    publishDate: "",
    expiryDate: "",
    createdBy: "Super Admin",
  },
];

const categories = [
  "Announcement",
  "System Alert",
  "Product Update",
  "Reminder",
  "Payment",
  "General",
];

const audiences = [
  "All Employees",
  "Admins",
  "Team Leads",
  "Developers",
  "All Clients",
  "Specific Company",
  "Everyone",
];

const priorities = ["Normal", "Important", "Urgent"];

const statuses = ["Draft", "Published", "Scheduled", "Expired"];

const emptyForm = {
  title: "",
  message: "",
  category: "Announcement",
  audience: "All Employees",
  company: "",
  priority: "Normal",
  status: "Draft",
  createdDate: today,
  publishDate: "",
  expiryDate: "",
};

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function Notifications() {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewNotification, setViewNotification] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const summary = useMemo(() => ({
    total: notifications.length,
    published: notifications.filter((item) => item.status === "Published").length,
    drafts: notifications.filter((item) => item.status === "Draft").length,
    scheduled: notifications.filter((item) => item.status === "Scheduled").length,
    urgent: notifications.filter((item) =>
      item.priority === "Urgent" && item.status !== "Expired"
    ).length,
  }), [notifications]);

  const filteredNotifications = notifications.filter((item) => {
    const query = search.toLowerCase();

    const matchesSearch = [
      item.title,
      item.message,
      item.category,
      item.audience,
      item.company,
    ].some((value) => (value || "").toLowerCase().includes(query));

    const matchesCategory =
      categoryFilter === "All" || item.category === categoryFilter;

    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;

    const matchesPriority =
      priorityFilter === "All" || item.priority === priorityFilter;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesStatus &&
      matchesPriority
    );
  });

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm, createdDate: today });
    setError("");
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      message: item.message,
      category: item.category,
      audience: item.audience,
      company: item.company || "",
      priority: item.priority,
      status: item.status,
      createdDate: item.createdDate,
      publishDate: item.publishDate || "",
      expiryDate: item.expiryDate || "",
    });
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm({ ...emptyForm, createdDate: today });
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const saveNotification = (event) => {
    event.preventDefault();

    if (!form.title.trim() || !form.message.trim()) {
      setError("Please enter a notification title and message.");
      return;
    }

    if (form.audience === "Specific Company" && !form.company.trim()) {
      setError("Please enter the company name for this audience.");
      return;
    }

    if (
      form.status !== "Draft" &&
      !form.publishDate
    ) {
      setError("Select a publish date for scheduled or published notifications.");
      return;
    }

    if (
      form.expiryDate &&
      form.publishDate &&
      form.expiryDate < form.publishDate
    ) {
      setError("Expiry date cannot be earlier than the publish date.");
      return;
    }

    if (form.status === "Published" && form.publishDate > today) {
      setError("A future notification must be saved as Scheduled.");
      return;
    }

    const notificationData = {
      ...form,
      title: form.title.trim(),
      message: form.message.trim(),
      company: form.company.trim(),
    };

    if (editingId) {
      setNotifications((previous) =>
        previous.map((item) =>
          item.id === editingId
            ? { ...item, ...notificationData }
            : item
        )
      );

      setViewNotification((previous) =>
        previous?.id === editingId
          ? { ...previous, ...notificationData }
          : previous
      );
    } else {
      setNotifications((previous) => [
        {
          ...notificationData,
          id: Date.now(),
          createdBy: "Super Admin",
        },
        ...previous,
      ]);
    }

    closeModal();
  };

  const deleteNotification = (item) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;

    setNotifications((previous) =>
      previous.filter((notification) => notification.id !== item.id)
    );

    if (viewNotification?.id === item.id) {
      setViewNotification(null);
    }
  };

  const publishNow = (item) => {
    const updated = {
      ...item,
      status: "Published",
      publishDate: today,
    };

    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === item.id ? updated : notification
      )
    );

    setViewNotification((previous) =>
      previous?.id === item.id ? updated : previous
    );
  };

  const resetFilters = () => {
    setSearch("");
    setCategoryFilter("All");
    setStatusFilter("All");
    setPriorityFilter("All");
  };

  const getAudienceLabel = (item) =>
    item.audience === "Specific Company"
      ? item.company || "Specific Company"
      : item.audience;

  return (
    <div className="notifications-page">
      <div className="notifications-heading">
        <div>
          <span className="notifications-eyebrow">COMMUNICATION CENTRE</span>
          <h1>Notifications</h1>
          <p>Create announcements, system alerts and updates for your audience.</p>
        </div>

        <button className="notifications-primary-btn" onClick={openAddModal}>
          <Plus size={18} /> Create Notification
        </button>
      </div>

      <div className="notifications-stats">
        <div className="notifications-stat-card">
          <div className="notifications-stat-icon neutral"><Bell size={20} /></div>
          <div><span>Total Notifications</span><h2>{summary.total}</h2></div>
        </div>

        <div className="notifications-stat-card">
          <div className="notifications-stat-icon green"><Send size={20} /></div>
          <div><span>Published</span><h2>{summary.published}</h2></div>
        </div>

        <div className="notifications-stat-card">
          <div className="notifications-stat-icon blue"><FileText size={20} /></div>
          <div><span>Drafts</span><h2>{summary.drafts}</h2></div>
        </div>

        <div className="notifications-stat-card">
          <div className="notifications-stat-icon gold"><CalendarDays size={20} /></div>
          <div><span>Scheduled</span><h2>{summary.scheduled}</h2></div>
        </div>

        <div className="notifications-stat-card">
          <div className="notifications-stat-icon red"><AlertTriangle size={20} /></div>
          <div><span>Urgent</span><h2>{summary.urgent}</h2></div>
        </div>
      </div>

      <div className="notifications-toolbar">
        <div className="notifications-search">
          <Search size={18} />
          <input
            placeholder="Search notifications..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
          <option value="All">All Categories</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>

        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="All">All Statuses</option>
          {statuses.map((status) => <option key={status}>{status}</option>)}
        </select>

        <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
          <option value="All">All Priorities</option>
          {priorities.map((priority) => <option key={priority}>{priority}</option>)}
        </select>

        <button className="notifications-reset-btn" onClick={resetFilters}>
          <Filter size={14} /> Reset
        </button>
      </div>

      <div className="notifications-list-card">
        <div className="notifications-list-heading">
          <div>
            <h3>Notification Register</h3>
            <p>{filteredNotifications.length} notifications found</p>
          </div>
        </div>

        <div className="notifications-table-wrap">
          <table className="notifications-table">
            <thead>
              <tr>
                <th>NOTIFICATION</th>
                <th>CATEGORY</th>
                <th>AUDIENCE</th>
                <th>PRIORITY</th>
                <th>PUBLISH DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredNotifications.length ? (
                filteredNotifications.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="notifications-title-cell">
                        <div className={`notifications-row-icon ${item.category.toLowerCase().replace(/\s+/g, "-")}`}>
                          {item.category === "Announcement" ? <Megaphone size={17} /> :
                            item.category === "System Alert" ? <Monitor size={17} /> :
                            item.category === "Reminder" ? <Clock3 size={17} /> :
                            item.category === "Payment" ? <Building2 size={17} /> :
                            <Bell size={17} />}
                        </div>
                        <div>
                          <strong>{item.title}</strong>
                          <span>{item.message}</span>
                        </div>
                      </div>
                    </td>

                    <td><span className="notifications-category">{item.category}</span></td>
                    <td><span className="notifications-audience"><Users size={13} /> {getAudienceLabel(item)}</span></td>
                    <td>
                      <span className={`notifications-priority ${item.priority.toLowerCase()}`}>
                        {item.priority}
                      </span>
                    </td>
                    <td>{formatDate(item.publishDate)}</td>
                    <td>
                      <span className={`notifications-status ${item.status.toLowerCase()}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div className="notifications-actions">
                        <button title="View" onClick={() => setViewNotification(item)}><Eye size={16} /></button>
                        <button title="Edit" onClick={() => openEditModal(item)}><Pencil size={16} /></button>
                        <button className="notifications-delete-action" title="Delete" onClick={() => deleteNotification(item)}><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="notifications-empty">
                    <Bell size={32} />
                    <strong>No notifications found</strong>
                    <span>Try changing your filters or create a notification.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="notifications-overlay" onMouseDown={closeModal}>
          <div className="notifications-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="notifications-modal-header">
              <div>
                <h2>{editingId ? "Edit Notification" : "Create Notification"}</h2>
                <p>Compose a message and choose who should receive it.</p>
              </div>
              <button type="button" onClick={closeModal}><X size={20} /></button>
            </div>

            <form onSubmit={saveNotification}>
              <div className="notifications-form-grid">
                <label className="notifications-full">
                  Notification Title <span>*</span>
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="Enter notification title"
                    required
                  />
                </label>

                <label>
                  Category
                  <select name="category" value={form.category} onChange={handleChange}>
                    {categories.map((category) => <option key={category}>{category}</option>)}
                  </select>
                </label>

                <label>
                  Priority
                  <select name="priority" value={form.priority} onChange={handleChange}>
                    {priorities.map((priority) => <option key={priority}>{priority}</option>)}
                  </select>
                </label>

                <label>
                  Target Audience
                  <select name="audience" value={form.audience} onChange={handleChange}>
                    {audiences.map((audience) => <option key={audience}>{audience}</option>)}
                  </select>
                </label>

                <label>
                  Status
                  <select name="status" value={form.status} onChange={handleChange}>
                    {statuses.filter((status) => status !== "Expired").map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>

                {form.audience === "Specific Company" && (
                  <label className="notifications-full">
                    Company Name <span>*</span>
                    <input
                      name="company"
                      value={form.company}
                      onChange={handleChange}
                      placeholder="Enter client company name"
                    />
                  </label>
                )}

                <label>
                  Publish Date
                  <input
                    type="date"
                    name="publishDate"
                    value={form.publishDate}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Expiry Date
                  <input
                    type="date"
                    name="expiryDate"
                    value={form.expiryDate}
                    onChange={handleChange}
                  />
                </label>

                <label className="notifications-full">
                  Notification Message <span>*</span>
                  <textarea
                    name="message"
                    rows="5"
                    value={form.message}
                    onChange={handleChange}
                    placeholder="Write your notification message..."
                    required
                  />
                </label>
              </div>

              {error && <div className="notifications-error">{error}</div>}

              <div className="notifications-modal-footer">
                <button type="button" className="notifications-cancel-btn" onClick={closeModal}>Cancel</button>
                <button type="submit" className="notifications-primary-btn">
                  {editingId ? "Save Changes" : "Create Notification"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewNotification && (
        <div className="notifications-overlay" onMouseDown={() => setViewNotification(null)}>
          <div className="notifications-modal notifications-view-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="notifications-modal-header">
              <div>
                <span className="notifications-eyebrow">NOTIFICATION DETAILS</span>
                <h2>{viewNotification.title}</h2>
                <p>Created by {viewNotification.createdBy || "Super Admin"}</p>
              </div>
              <button type="button" onClick={() => setViewNotification(null)}><X size={20} /></button>
            </div>

            <div className="notifications-view-content">
              <div className="notifications-view-badges">
                <span className={`notifications-status ${viewNotification.status.toLowerCase()}`}>{viewNotification.status}</span>
                <span className={`notifications-priority ${viewNotification.priority.toLowerCase()}`}>{viewNotification.priority}</span>
                <span className="notifications-category">{viewNotification.category}</span>
              </div>

              <div className="notifications-view-info">
                <div><Users size={16} /><span>Audience</span><strong>{getAudienceLabel(viewNotification)}</strong></div>
                <div><CalendarDays size={16} /><span>Publish Date</span><strong>{formatDate(viewNotification.publishDate)}</strong></div>
                <div><Clock3 size={16} /><span>Expiry Date</span><strong>{formatDate(viewNotification.expiryDate)}</strong></div>
              </div>

              <div className="notifications-message-box">
                <h3>Message</h3>
                <p>{viewNotification.message}</p>
              </div>

              <div className="notifications-view-actions">
                <button className="notifications-cancel-btn" onClick={() => openEditModal(viewNotification)}>
                  <Pencil size={15} /> Edit
                </button>

                {viewNotification.status !== "Published" && (
                  <button className="notifications-primary-btn" onClick={() => publishNow(viewNotification)}>
                    <Send size={15} /> Publish Now
                  </button>
                )}
              </div>
            </div>

            <div className="notifications-modal-footer">
              <button className="notifications-cancel-btn" onClick={() => setViewNotification(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Notifications;
