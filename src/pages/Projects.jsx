
import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  FolderKanban,
  X,
  Pencil,
  Trash2,
  Eye,
  CalendarDays,
  UserRound,
  Building2,
  Code2,
  Clock3,
  CheckCircle2,
  PauseCircle,
  Rocket,
  Layers3
} from "lucide-react";

import "./Projects.css";

const emptyForm = {
  name: "",
  projectId: "",
  category: "Web Application",
  organization: "",
  manager: "",
  startDate: "",
  dueDate: "",
  status: "Planning",
  progress: 0,
  technologies: "",
  description: ""
};

const statusOptions = [
  "Planning",
  "Development",
  "Testing",
  "Live",
  "On Hold",
  "Completed"
];

const categoryOptions = [
  "Web Application",
  "Mobile Application",
  "Website",
  "Desktop Application",
  "AI Solution",
  "Other"
];

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewingProject, setViewingProject] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        project.name.toLowerCase().includes(searchText) ||
        project.projectId.toLowerCase().includes(searchText) ||
        project.organization.toLowerCase().includes(searchText) ||
        project.manager.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "All" || project.status === statusFilter;

      const matchesCategory =
        categoryFilter === "All" || project.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [projects, search, statusFilter, categoryFilter]);

  const countByStatus = (status) =>
    projects.filter((project) => project.status === status).length;

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (project) => {
    setEditingId(project.id);
    setForm({
      name: project.name,
      projectId: project.projectId,
      category: project.category,
      organization: project.organization,
      manager: project.manager,
      startDate: project.startDate,
      dueDate: project.dueDate,
      status: project.status,
      progress: project.progress,
      technologies: project.technologies,
      description: project.description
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
      [name]: name === "progress" ? Number(value) : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Project name is required.");
      return;
    }

    if (!form.projectId.trim()) {
      setError("Project ID is required.");
      return;
    }

    if (!form.organization.trim()) {
      setError("Organization / Client name is required.");
      return;
    }

    if (!form.manager.trim()) {
      setError("Project manager is required.");
      return;
    }

    const duplicateId = projects.some(
      (project) =>
        project.projectId.toLowerCase() === form.projectId.trim().toLowerCase() &&
        project.id !== editingId
    );

    if (duplicateId) {
      setError("This Project ID already exists. Please use another ID.");
      return;
    }

    if (editingId) {
      setProjects((previous) =>
        previous.map((project) =>
          project.id === editingId
            ? { ...project, ...form }
            : project
        )
      );
    } else {
      const newProject = {
        id: Date.now(),
        ...form,
        name: form.name.trim(),
        projectId: form.projectId.trim(),
        organization: form.organization.trim(),
        manager: form.manager.trim(),
        createdAt: new Date().toLocaleDateString("en-IN")
      };

      setProjects((previous) => [newProject, ...previous]);
    }

    closeModal();
  };

  const deleteProject = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmed) return;

    setProjects((previous) =>
      previous.filter((project) => project.id !== id)
    );
  };

  const getStatusClass = (status) => {
    const classes = {
      Planning: "planning",
      Development: "development",
      Testing: "testing",
      Live: "live",
      "On Hold": "on-hold",
      Completed: "completed"
    };

    return classes[status] || "planning";
  };

  const totalProjects = projects.length;
  const activeProjects = projects.filter(
    (project) =>
      ["Development", "Testing"].includes(project.status)
  ).length;
  const liveProjects = countByStatus("Live");
  const completedProjects = countByStatus("Completed");

  return (
    <div className="projects-page">

      {/* HEADER */}

      <div className="projects-page-header">
        <div>
          <div className="projects-eyebrow">
            <FolderKanban size={15} />
            BUSINESS MANAGEMENT
          </div>

          <h1>Projects</h1>

          <p>
            Plan, track and manage all ManjalKaru software projects.
          </p>
        </div>

        <button className="projects-add-button" onClick={openAddModal}>
          <Plus size={19} />
          Create Project
        </button>
      </div>

      {/* SUMMARY */}

      <div className="projects-summary-grid">

        <div className="projects-summary-card">
          <div className="projects-summary-icon total">
            <Layers3 size={22} />
          </div>
          <div>
            <span>Total Projects</span>
            <h2>{totalProjects}</h2>
          </div>
        </div>

        <div className="projects-summary-card">
          <div className="projects-summary-icon active">
            <Clock3 size={22} />
          </div>
          <div>
            <span>In Progress</span>
            <h2>{activeProjects}</h2>
          </div>
        </div>

        <div className="projects-summary-card">
          <div className="projects-summary-icon live">
            <Rocket size={22} />
          </div>
          <div>
            <span>Live Projects</span>
            <h2>{liveProjects}</h2>
          </div>
        </div>

        <div className="projects-summary-card">
          <div className="projects-summary-icon completed">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <span>Completed</span>
            <h2>{completedProjects}</h2>
          </div>
        </div>

      </div>

      {/* PROJECT TABLE */}

      <div className="projects-table-container">

        <div className="projects-toolbar">
          <div>
            <h2>All Projects</h2>
            <p>View and manage your software development projects.</p>
          </div>

          <div className="projects-filters">

            <div className="projects-search">
              <Search size={18} />
              <input
                placeholder="Search projects..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="projects-filter"
            >
              <option value="All">All Status</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="projects-filter"
            >
              <option value="All">All Categories</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

          </div>
        </div>

        <div className="projects-table-scroll">
          <table className="projects-table">
            <thead>
              <tr>
                <th>PROJECT</th>
                <th>ORGANIZATION</th>
                <th>CATEGORY</th>
                <th>MANAGER</th>
                <th>PROGRESS</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredProjects.length > 0 ? (
                filteredProjects.map((project) => (
                  <tr key={project.id}>

                    <td>
                      <div className="projects-name-cell">
                        <div className="projects-company-icon">
                          <FolderKanban size={19} />
                        </div>
                        <div>
                          <strong>{project.name}</strong>
                          <span>{project.projectId}</span>
                        </div>
                      </div>
                    </td>

                    <td>{project.organization}</td>

                    <td>{project.category}</td>

                    <td>{project.manager}</td>

                    <td>
                      <div className="projects-progress-cell">
                        <div className="projects-progress-track">
                          <div
                            className="projects-progress-fill"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                        <span>{project.progress}%</span>
                      </div>
                    </td>

                    <td>
                      <span className={`projects-status ${getStatusClass(project.status)}`}>
                        {project.status}
                      </span>
                    </td>

                    <td>
                      <div className="projects-action-buttons">

                        <button
                          title="View project"
                          onClick={() => setViewingProject(project)}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          title="Edit project"
                          onClick={() => openEditModal(project)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          title="Delete project"
                          className="projects-delete-action"
                          onClick={() => deleteProject(project.id)}
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7">
                    <div className="projects-empty-state">
                      <div className="projects-empty-icon">
                        <FolderKanban size={30} />
                      </div>

                      <h3>
                        {projects.length === 0
                          ? "No projects created yet"
                          : "No matching projects found"}
                      </h3>

                      <p>
                        {projects.length === 0
                          ? "Create your first project to start tracking development."
                          : "Try changing your search or filters."}
                      </p>

                      {projects.length === 0 && (
                        <button className="projects-add-button" onClick={openAddModal}>
                          <Plus size={18} />
                          Create Project
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="projects-table-footer">
          Showing {filteredProjects.length} of {projects.length} projects
        </div>

      </div>

      {/* ADD / EDIT MODAL */}

      {showModal && (
        <div className="projects-modal-overlay" onClick={closeModal}>
          <div className="projects-modal" onClick={(e) => e.stopPropagation()}>

            <div className="projects-modal-header">
              <div>
                <h2>{editingId ? "Edit Project" : "Create New Project"}</h2>
                <p>Enter the project information below.</p>
              </div>

              <button className="projects-modal-close" onClick={closeModal}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="projects-form-grid">

                <div className="projects-form-group">
                  <label>Project Name *</label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter project name"
                  />
                </div>

                <div className="projects-form-group">
                  <label>Project ID *</label>
                  <input
                    name="projectId"
                    value={form.projectId}
                    onChange={handleChange}
                    placeholder="Example: MK-PROJ-001"
                  />
                </div>

                <div className="projects-form-group">
                  <label>Project Category *</label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                  >
                    {categoryOptions.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                <div className="projects-form-group">
                  <label>Organization / Client *</label>
                  <input
                    name="organization"
                    value={form.organization}
                    onChange={handleChange}
                    placeholder="Enter organization name"
                  />
                </div>

                <div className="projects-form-group">
                  <label>Project Manager *</label>
                  <input
                    name="manager"
                    value={form.manager}
                    onChange={handleChange}
                    placeholder="Enter manager name"
                  />
                </div>

                <div className="projects-form-group">
                  <label>Project Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="projects-form-group">
                  <label>Start Date</label>
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="projects-form-group">
                  <label>Expected Delivery</label>
                  <input
                    type="date"
                    name="dueDate"
                    value={form.dueDate}
                    min={form.startDate || undefined}
                    onChange={handleChange}
                  />
                </div>

                <div className="projects-form-group full">
                  <div className="projects-progress-label">
                    <label>Project Progress</label>
                    <strong>{form.progress}%</strong>
                  </div>

                  <input
                    type="range"
                    name="progress"
                    min="0"
                    max="100"
                    value={form.progress}
                    onChange={handleChange}
                    className="projects-range"
                  />
                </div>

                <div className="projects-form-group full">
                  <label>Technology Stack</label>
                  <input
                    name="technologies"
                    value={form.technologies}
                    onChange={handleChange}
                    placeholder="Example: React, Node.js, MySQL"
                  />
                </div>

                <div className="projects-form-group full">
                  <label>Project Description</label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Briefly describe this project..."
                    rows="3"
                  />
                </div>

              </div>

              {error && (
                <div className="projects-form-error">{error}</div>
              )}

              <div className="projects-modal-footer">
                <button
                  type="button"
                  className="projects-cancel-button"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button type="submit" className="projects-save-button">
                  {editingId ? "Save Changes" : "Create Project"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* VIEW PROJECT MODAL */}

      {viewingProject && (
        <div
          className="projects-modal-overlay"
          onClick={() => setViewingProject(null)}
        >
          <div
            className="projects-modal projects-view-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="projects-modal-header">
              <div>
                <h2>Project Details</h2>
                <p>Complete project information</p>
              </div>

              <button
                className="projects-modal-close"
                onClick={() => setViewingProject(null)}
              >
                <X size={21} />
              </button>
            </div>

            <div className="projects-view-heading">
              <div className="projects-view-icon">
                <FolderKanban size={27} />
              </div>

              <div>
                <h3>{viewingProject.name}</h3>
                <span>{viewingProject.projectId}</span>
              </div>

              <span className={`projects-status ${getStatusClass(viewingProject.status)}`}>
                {viewingProject.status}
              </span>
            </div>

            <div className="projects-view-progress">
              <div>
                <span>Project Progress</span>
                <strong>{viewingProject.progress}%</strong>
              </div>

              <div className="projects-progress-track">
                <div
                  className="projects-progress-fill"
                  style={{ width: `${viewingProject.progress}%` }}
                />
              </div>
            </div>

            <div className="projects-details-grid">

              <div>
                <Layers3 size={18} />
                <span>Category</span>
                <strong>{viewingProject.category || "—"}</strong>
              </div>

              <div>
                <Building2 size={18} />
                <span>Organization</span>
                <strong>{viewingProject.organization || "—"}</strong>
              </div>

              <div>
                <UserRound size={18} />
                <span>Project Manager</span>
                <strong>{viewingProject.manager || "—"}</strong>
              </div>

              <div>
                <CalendarDays size={18} />
                <span>Start Date</span>
                <strong>{viewingProject.startDate || "—"}</strong>
              </div>

              <div>
                <CalendarDays size={18} />
                <span>Expected Delivery</span>
                <strong>{viewingProject.dueDate || "—"}</strong>
              </div>

              <div>
                <Code2 size={18} />
                <span>Technology Stack</span>
                <strong>{viewingProject.technologies || "—"}</strong>
              </div>

              <div className="full">
                <span>Description</span>
                <strong>{viewingProject.description || "No description added."}</strong>
              </div>

            </div>

            <div className="projects-modal-footer">
              <button
                className="projects-cancel-button"
                onClick={() => setViewingProject(null)}
              >
                Close
              </button>

              <button
                className="projects-save-button"
                onClick={() => {
                  setViewingProject(null);
                  openEditModal(viewingProject);
                }}
              >
                <Pencil size={16} />
                Edit Project
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
