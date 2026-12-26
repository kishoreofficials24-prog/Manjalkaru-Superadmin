
const model = require("./organizationsModel");

function asyncHandler(fn) {
  return (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);
}

function parseId(value) {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    const error = new Error("Invalid organization ID");
    error.status = 400;
    throw error;
  }

  return id;
}

function validateBody(req) {
  if (
    !req.body ||
    typeof req.body !== "object" ||
    Array.isArray(req.body)
  ) {
    const error = new Error("Request body must be a valid JSON object");
    error.status = 400;
    throw error;
  }
}

const getAll = async (req, res) => {
  const organizations = await model.getAll();

  res.json({
    success: true,
    data: organizations,
  });
};

const getById = async (req, res) => {
  const id = parseId(req.params.id);
  const organization = await model.getById(id);

  if (!organization) {
    return res.status(404).json({
      success: false,
      message: "Organization not found",
    });
  }

  res.json({
    success: true,
    data: organization,
  });
};

const create = async (req, res) => {
  validateBody(req);

  const organization = await model.create(req.body);

  res.status(201).json({
    success: true,
    message: "Organization created successfully",
    data: organization,
  });
};

const update = async (req, res) => {
  validateBody(req);

  const id = parseId(req.params.id);
  const organization = await model.update(id, req.body);

  if (!organization) {
    return res.status(404).json({
      success: false,
      message: "Organization not found",
    });
  }

  res.json({
    success: true,
    message: "Organization updated successfully",
    data: organization,
  });
};

const updateStatus = async (req, res) => {
  validateBody(req);

  const id = parseId(req.params.id);
  const status = req.body.status;

  if (
    typeof status !== "string" ||
    !["active", "inactive"].includes(status.toLowerCase())
  ) {
    return res.status(400).json({
      success: false,
      message: "Status must be active or inactive",
    });
  }

  const organization = await model.updateStatus(id, status);

  if (!organization) {
    return res.status(404).json({
      success: false,
      message: "Organization not found",
    });
  }

  res.json({
    success: true,
    message: "Organization status updated successfully",
    data: organization,
  });
};

const remove = async (req, res) => {
  const id = parseId(req.params.id);
  const removed = await model.remove(id);

  if (!removed) {
    return res.status(404).json({
      success: false,
      message: "Organization not found",
    });
  }

  res.json({
    success: true,
    message: "Organization deactivated successfully",
  });
};

module.exports = {
  asyncHandler,
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
