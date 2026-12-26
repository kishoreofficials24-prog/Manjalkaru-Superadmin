
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  parseId,
  formatDate,
} = require("../../lib/utils");

const model = require("./projectsModel");

const STATUS_OPTIONS = [
  "Planning",
  "Development",
  "Testing",
  "Live",
  "On Hold",
  "Completed",
  "Active",
  "Inactive",
];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// Map the database status to the legacy API response.
function toJson(row) {
  const isActive = row.status === "Active";

  return {
    id: row.id,
    name: row.name,
    projectId: row.code,
    category: "",
    organization: "",
    manager: "",
    startDate: "",
    dueDate: "",
    status: isActive ? "Live" : "On Hold",
    progress: 0,
    technologies: "",
    description: row.description || "",
    createdAt: formatDate(row.created_at),
  };
}

function readBody(body = {}) {
  const name = v.text(body, "name", "Project name", {
    required: true,
    max: 150,
  });

  const projectId = v.text(body, "projectId", "Project ID", {
    required: true,
    max: 50,
  });

  const description = v.text(body, "description", "Description", {
    max: 5000,
  });

  const requestedStatus = v.oneOf(
    body,
    "status",
    "Status",
    STATUS_OPTIONS,
    "Active"
  );

  // sa_projects supports only Active and Inactive.
  const status =
    requestedStatus === "On Hold" ||
    requestedStatus === "Inactive"
      ? "Inactive"
      : "Active";

  return {
    name,
    projectId,
    description,
    status,
  };
}

async function findRow(id) {
  const projectId = parseId(id);
  const row = await model.findById(projectId);

  if (!row) {
    throw new HttpError(404, "Project not found.");
  }

  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const existing = await model.findByProjectId(
    data.projectId,
    currentId
  );

  if (existing) {
    throw new HttpError(
      409,
      "This Project ID already exists. Please use another ID."
    );
  }
}

// GET /api/projects
const getAll = asyncHandler(async (req, res) => {
  const rows = await model.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
});

// GET /api/projects/:id
const getById = asyncHandler(async (req, res) => {
  const row = await findRow(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
});

// POST /api/projects
const create = asyncHandler(async (req, res) => {
  const data = readBody(req.body);

  await checkDuplicates(data);

  const row = await model.create(data);

  await logActivity(
    req,
    "Create",
    "Projects",
    `Created project ${data.name}`
  );

  res.status(201).json({
    success: true,
    data: toJson(row),
  });
});

// PUT /api/projects/:id
const update = asyncHandler(async (req, res) => {
  const existing = await findRow(req.params.id);
  const data = readBody(req.body);

  await checkDuplicates(data, existing.id);

  const updatedRow = await model.update(existing.id, data);

  await logActivity(
    req,
    "Update",
    "Projects",
    `Updated project ${data.name}`
  );

  res.json({
    success: true,
    data: toJson(updatedRow),
  });
});

// DELETE /api/projects/:id
const remove = asyncHandler(async (req, res) => {
  const existing = await findRow(req.params.id);

  await model.remove(existing.id);

  await logActivity(
    req,
    "Delete",
    "Projects",
    `Deleted project ${existing.name}`
  );

  res.json({ success: true });
});

module.exports = {
  asyncHandler,
  getAll,
  getById,
  create,
  update,
  remove,
};
