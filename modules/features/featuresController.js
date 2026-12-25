
const featuresModel = require("./featuresModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { HttpError, now } = require("../../lib/utils");

const MODULE = "Feature Control";

const STATUS_OPTIONS = ["Active", "Inactive"];

function featureJson(row) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    product: row.product,
    category: row.category,
    description: row.description || "",
    status: row.status,
  };
}

function readFeature(body = {}) {
  return {
    code: v.text(body, "code", "Feature code", {
      required: true,
      max: 60,
    }),
    name: v.text(body, "name", "Feature name", {
      required: true,
      max: 150,
    }),
    product: v.text(body, "product", "Product", {
      required: true,
      max: 150,
    }),
    category:
      v.text(body, "category", "Category", {
        max: 60,
      }) || "General",
    description: v.text(body, "description", "Description", {
      max: 5000,
    }),
    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Active"
    ),
  };
}

function accessJson(row, overrides) {
  return {
    id: row.id,
    client: row.client,
    product: row.product,
    plan: row.plan_name,
    overrides: Object.fromEntries(
      overrides
        .filter((item) => item.client_access_id === row.id)
        .map((item) => [
          item.feature_id,
          Boolean(item.enabled),
        ])
    ),
  };
}

// GET /api/features
async function getAll(req, res) {
  const [
    features,
    plans,
    access,
    overrides,
  ] = await Promise.all([
    featuresModel.getAllFeatures(),
    featuresModel.getPlanDefaults(),
    featuresModel.getClientAccess(),
    featuresModel.getClientOverrides(),
  ]);

  res.json({
    success: true,
    data: {
      features: features.map(featureJson),

      planDefaults: plans.map((row) => ({
        id: row.id,
        plan: row.plan_name,
        product: row.product,
        featureId: row.feature_id,
        enabled: Boolean(row.enabled),
      })),

      clientAccess: access.map((row) =>
        accessJson(row, overrides)
      ),
    },
  });
}

// PUT /api/features/plan-defaults
async function updatePlanDefault(req, res) {
  const plan = v.text(
    req.body,
    "plan",
    "Plan",
    { required: true, max: 60 }
  );

  const feature = await featuresModel.findFeature(
    req.body?.featureId
  );

  const enabled = v.bool(req.body, "enabled");

  await featuresModel.upsertPlanDefault(
    plan,
    feature.id,
    enabled
  );

  await logActivity(
    req,
    "Update",
    MODULE,
    `${enabled ? "Enabled" : "Disabled"} ${feature.name} in ${plan} plan`
  );

  res.json({ success: true });
}

// POST /api/features/access
async function createClientAccess(req, res) {
  const client = v.text(
    req.body,
    "client",
    "Client",
    { required: true, max: 100 }
  );

  const product = v.text(
    req.body,
    "product",
    "Product",
    { required: true, max: 80 }
  );

  const plan = v.text(
    req.body,
    "plan",
    "Plan",
    { required: true, max: 60 }
  );

  const exists =
    await featuresModel.findDuplicateClientAccess(
      client,
      product
    );

  if (exists) {
    throw new HttpError(
      409,
      "This client already has an assignment for this product."
    );
  }

  const id = await featuresModel.createClientAccess(
    client,
    product,
    plan,
    now()
  );

  await logActivity(
    req,
    "Create",
    MODULE,
    `Added ${client} access to ${product} (${plan})`
  );

  res.status(201).json({
    success: true,
    data: {
      id,
      client,
      product,
      plan,
      overrides: {},
    },
  });
}

// PUT /api/features/access/:id/overrides/:featureId
async function updateClientOverride(req, res) {
  const access = await featuresModel.findClientAccess(
    req.params.id
  );

  const feature = await featuresModel.findFeature(
    req.params.featureId
  );

  if (feature.product !== access.product) {
    throw new HttpError(
      400,
      "This feature belongs to another product."
    );
  }

  const enabled = v.bool(req.body, "enabled");

  await featuresModel.upsertClientOverride(
    access.id,
    feature.id,
    enabled
  );

  await logActivity(
    req,
    "Update",
    MODULE,
    `${enabled ? "Enabled" : "Disabled"} ${feature.name} for ${access.client}`
  );

  res.json({ success: true });
}

// DELETE /api/features/access/:id/overrides/:featureId
async function deleteClientOverride(req, res) {
  const access = await featuresModel.findClientAccess(
    req.params.id
  );

  await featuresModel.deleteClientOverride(
    access.id,
    req.params.featureId
  );

  await logActivity(
    req,
    "Update",
    MODULE,
    `Reset a feature to plan default for ${access.client}`
  );

  res.json({ success: true });
}

// DELETE /api/features/access/:id
async function deleteClientAccess(req, res) {
  const access = await featuresModel.findClientAccess(
    req.params.id
  );

  await featuresModel.deleteClientAccess(access.id);

  await logActivity(
    req,
    "Delete",
    MODULE,
    `Removed ${access.client} access to ${access.product}`
  );

  res.json({ success: true });
}

// POST /api/features
async function create(req, res) {
  const data = readFeature(req.body);

  await featuresModel.checkFeatureCode(data.code);

  const id = await featuresModel.createFeature(data, now());

  await logActivity(
    req,
    "Create",
    MODULE,
    `Created feature ${data.name}`
  );

  const feature = await featuresModel.findFeature(id);

  res.status(201).json({
    success: true,
    data: featureJson(feature),
  });
}

// PUT /api/features/:id
async function update(req, res) {
  const existing = await featuresModel.findFeature(
    req.params.id
  );

  const data = readFeature(req.body);

  await featuresModel.checkFeatureCode(
    data.code,
    existing.id
  );

  await featuresModel.updateFeature(existing.id, data);

  await logActivity(
    req,
    "Update",
    MODULE,
    `Updated feature ${data.name}`
  );

  const feature = await featuresModel.findFeature(existing.id);

  res.json({
    success: true,
    data: featureJson(feature),
  });
}

// PATCH /api/features/:id/status
async function updateStatus(req, res) {
  const feature = await featuresModel.findFeature(
    req.params.id
  );

  const status = v.oneOf(
    req.body,
    "status",
    "Status",
    STATUS_OPTIONS
  );

  await featuresModel.updateFeatureStatus(
    feature.id,
    status
  );

  await logActivity(
    req,
    "Update",
    MODULE,
    `Changed feature ${feature.name} status to ${status}`
  );

  const updated = await featuresModel.findFeature(feature.id);

  res.json({
    success: true,
    data: featureJson(updated),
  });
}

// DELETE /api/features/:id
async function remove(req, res) {
  const feature = await featuresModel.findFeature(
    req.params.id
  );

  await featuresModel.deleteFeature(feature.id);

  await logActivity(
    req,
    "Delete",
    MODULE,
    `Deleted feature ${feature.name}`
  );

  res.json({ success: true });
}

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = {
  asyncHandler,
  featureJson,
  readFeature,
  accessJson,
  getAll,
  updatePlanDefault,
  createClientAccess,
  updateClientOverride,
  deleteClientOverride,
  deleteClientAccess,
  create,
  update,
  updateStatus,
  remove,
};
