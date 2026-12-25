// FEATURE CONTROL  ->  /api/features
// Three tabs: feature catalogue, plan defaults, client access.
const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, now } = require("../lib/utils");

const router = express.Router();
const MODULE = "Feature Control";
const STATUS_OPTIONS = ["Active", "Inactive"];

const featureJson = (row) => ({
  id: row.id,
  code: row.code,
  name: row.name,
  product: row.product,
  category: row.category,
  description: row.description || "",
  status: row.status,
});

function readFeature(body) {
  return {
    code: v.text(body, "code", "Feature code", { required: true, max: 60 }),
    name: v.text(body, "name", "Feature name", { required: true, max: 150 }),
    product: v.text(body, "product", "Product", { required: true, max: 150 }),
    category: v.text(body, "category", "Category", { max: 60 }) || "General",
    description: v.text(body, "description", "Description", { max: 5000 }),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Active"),
  };
}

async function findFeature(id) {
  const [row] = await db.query("SELECT * FROM features WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Feature not found.");
  return row;
}

async function checkCode(code, currentId = 0) {
  const [same] = await db.query("SELECT id FROM features WHERE code = ? AND id <> ?", [code, currentId]);
  if (same) throw new HttpError(409, "This feature code already exists.");
}

async function findAccess(id) {
  const [row] = await db.query("SELECT * FROM client_access WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Client access record not found.");
  return row;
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
        .map((item) => [item.feature_id, Boolean(item.enabled)])
    ),
  };
}

// GET /api/features - everything the page needs in one call
router.get("/", async (req, res) => {
  const features = await db.query("SELECT * FROM features ORDER BY id DESC");
  const plans = await db.query(
    `SELECT plan_features.*, features.product FROM plan_features
     JOIN features ON features.id = plan_features.feature_id ORDER BY plan_features.id`
  );
  const access = await db.query("SELECT * FROM client_access ORDER BY id DESC");
  const overrides = await db.query("SELECT * FROM client_feature_overrides");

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
      clientAccess: access.map((row) => accessJson(row, overrides)),
    },
  });
});

// PUT /api/features/plan-defaults   body: { plan, featureId, enabled }
router.put("/plan-defaults", async (req, res) => {
  const plan = v.text(req.body, "plan", "Plan", { required: true, max: 60 });
  const feature = await findFeature(req.body?.featureId);
  const enabled = v.bool(req.body, "enabled");
  await db.query(
    `INSERT INTO plan_features (plan_name, feature_id, enabled) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE enabled = VALUES(enabled)`,
    [plan, feature.id, enabled]
  );
  await logActivity(req, "Update", MODULE, `${enabled ? "Enabled" : "Disabled"} ${feature.name} in ${plan} plan`);
  res.json({ success: true });
});

// POST /api/features/access   body: { client, product, plan }
router.post("/access", async (req, res) => {
  const client = v.text(req.body, "client", "Client", { required: true, max: 100 });
  const product = v.text(req.body, "product", "Product", { required: true, max: 80 });
  const plan = v.text(req.body, "plan", "Plan", { required: true, max: 60 });
  const [same] = await db.query("SELECT id FROM client_access WHERE client = ? AND product = ?", [client, product]);
  if (same) throw new HttpError(409, "This client already has an assignment for this product.");

  const result = await db.query(
    "INSERT INTO client_access (client, product, plan_name, created_at) VALUES (?, ?, ?, ?)",
    [client, product, plan, now()]
  );
  await logActivity(req, "Create", MODULE, `Added ${client} access to ${product} (${plan})`);
  res.status(201).json({ success: true, data: { id: result.insertId, client, product, plan, overrides: {} } });
});

// PUT /api/features/access/:id/overrides/:featureId   body: { enabled }
router.put("/access/:id/overrides/:featureId", async (req, res) => {
  const access = await findAccess(req.params.id);
  const feature = await findFeature(req.params.featureId);
  if (feature.product !== access.product) {
    throw new HttpError(400, "This feature belongs to another product.");
  }
  const enabled = v.bool(req.body, "enabled");
  await db.query(
    `INSERT INTO client_feature_overrides (client_access_id, feature_id, enabled) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE enabled = VALUES(enabled)`,
    [access.id, feature.id, enabled]
  );
  await logActivity(req, "Update", MODULE, `${enabled ? "Enabled" : "Disabled"} ${feature.name} for ${access.client}`);
  res.json({ success: true });
});

// DELETE /api/features/access/:id/overrides/:featureId - back to the plan default
router.delete("/access/:id/overrides/:featureId", async (req, res) => {
  const access = await findAccess(req.params.id);
  await db.query("DELETE FROM client_feature_overrides WHERE client_access_id = ? AND feature_id = ?", [
    access.id,
    parseId(req.params.featureId),
  ]);
  await logActivity(req, "Update", MODULE, `Reset a feature to plan default for ${access.client}`);
  res.json({ success: true });
});

// DELETE /api/features/access/:id
router.delete("/access/:id", async (req, res) => {
  const access = await findAccess(req.params.id);
  await db.query("DELETE FROM client_access WHERE id = ?", [access.id]);
  await logActivity(req, "Delete", MODULE, `Removed ${access.client} access to ${access.product}`);
  res.json({ success: true });
});

// POST /api/features
router.post("/", async (req, res) => {
  const data = readFeature(req.body);
  await checkCode(data.code);
  const result = await db.query(
    "INSERT INTO features (code, name, product, category, description, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [data.code, data.name, data.product, data.category, data.description, data.status, now()]
  );
  await logActivity(req, "Create", MODULE, `Created feature ${data.name}`);
  res.status(201).json({ success: true, data: featureJson(await findFeature(result.insertId)) });
});

// PUT /api/features/:id
router.put("/:id", async (req, res) => {
  const row = await findFeature(req.params.id);
  const data = readFeature(req.body);
  await checkCode(data.code, row.id);
  await db.query(
    "UPDATE features SET code = ?, name = ?, product = ?, category = ?, description = ?, status = ? WHERE id = ?",
    [data.code, data.name, data.product, data.category, data.description, data.status, row.id]
  );
  await logActivity(req, "Update", MODULE, `Updated feature ${data.name}`);
  res.json({ success: true, data: featureJson(await findFeature(row.id)) });
});

// PATCH /api/features/:id/status   body: { status }
router.patch("/:id/status", async (req, res) => {
  const row = await findFeature(req.params.id);
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  await db.query("UPDATE features SET status = ? WHERE id = ?", [status, row.id]);
  await logActivity(req, "Update", MODULE, `Changed feature ${row.name} status to ${status}`);
  res.json({ success: true, data: featureJson(await findFeature(row.id)) });
});

// DELETE /api/features/:id - plan defaults and client overrides are removed by the foreign keys
router.delete("/:id", async (req, res) => {
  const row = await findFeature(req.params.id);
  await db.query("DELETE FROM features WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", MODULE, `Deleted feature ${row.name}`);
  res.json({ success: true });
});

module.exports = router;
