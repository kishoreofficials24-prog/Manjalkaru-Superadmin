
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  parseId,
  formatDate,
  now,
} = require("../../lib/utils");

const model = require("./projectsModel");

const CATEGORY_OPTIONS = [
  "Web Application",
  "Mobile Application",
  "Website",
  "Desktop Application",
  "AI Solution",
  "Other",
];

const STATUS_OPTIONS = [
  "Planning",
  "Development",
  "Testing",
  "Live",
  "On Hold",
  "Completed",
];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// Database row -> JSON used by the Projects page
function toJson(row) {
  return {
    id: row.id,
    name: row.name,
    projectId: row.project_id,
    category: row.category,
    organization: row.organization,
    manager: row.manager,
    startDate: row.start_date || "",
    dueDate: row.due_date || "",
    status: row.status,
    progress: row.progress,
    technologies: row.technologies,
    description: row.description || "",
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    name: v.text(body, "name", "Project name", {
      required: true,
      max: 150,
    }),

    projectId: v.text(body, "projectId", "Project ID", {
      required: true,
      max: 60,
    }),

    category: v.oneOf(
      body,
      "category",
      "Category",
      CATEGORY_OPTIONS,
      "Web Application"
    ),

    organization: v.text(
      body,
      "organization",
      "Organization / Client name",
      { required: true, max: 150 }
    ),

    manager: v.text(
      body,
      "manager",
      "Project manager",
      { required: true, max: 150 }
    ),

    startDate: v.date(body, "startDate", "Start date"),

    dueDate: v.date(body, "dueDate", "Due date"),

    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Planning"
    ),

    progress: v.int(body, "progress", "Progress", {
      min: 0,
      max: 100,
    }),

    technologies: v.text(
      body,
      "technologies",
      "Technologies",
      { max: 500 }
    ),

    description: v.text(
      body,
      "description",
      "Description",
      { max: 5000 }
    ),
  };

  if (
    data.startDate &&
    data.dueDate &&
    data.dueDate < data.startDate
  ) {
    throw new HttpError(
      400,
      "Due date cannot be earlier than the start date."
    );
  }

  return data;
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

  const row = await model.create(data, now());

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

  const updatedRow = await model.update(
    existing.id,
    data
  );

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
