// PRODUCTS  ->  /api/products

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatId, formatDate, now } = require("../lib/utils");

const router = express.Router();

const CATEGORY_OPTIONS = ["Web Application", "Mobile Application", "Website", "Desktop Application", "AI Solution", "Other"];
const STATUS_OPTIONS = ["Active", "In Development", "Inactive"];

// Database row -> JSON used by the Products page
function toJson(row) {
  return {
    id: formatId(row.id, "PRD"),
    name: row.name,
    code: row.code,
    category: row.category,
    version: row.version,
    billingType: row.billing_type,
    price: row.price,
    status: row.status,
    description: row.description || "",
    features: row.features || "",
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    name: v.text(body, "name", "Product name", { required: true, max: 150 }),
    code: v.text(body, "code", "Product code", { required: true, max: 60 }),
    category: v.oneOf(body, "category", "Category", CATEGORY_OPTIONS, "Web Application"),
    version: v.text(body, "version", "Version", { required: true, max: 30 }),
    billingType: v.text(body, "billingType", "Billing type", { max: 40 }) || "One Time",
    price: v.money(body, "price", "Price", { required: true }),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "In Development"),
    description: v.text(body, "description", "Description", { max: 5000 }),
    features: v.text(body, "features", "Features", { max: 5000 }),
  };

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM products WHERE id = ?", [parseId(id, "PRD")]);
  if (!row) throw new HttpError(404, "Product not found.");
  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [sameCode] = await db.query("SELECT id FROM products WHERE code = ? AND id <> ?", [data.code, currentId]);
  if (sameCode) throw new HttpError(409, "This product code already exists.");
}

// GET /api/products
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM products ORDER BY id ASC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/products/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/products
router.post("/", async (req, res) => {
  const data = readBody(req.body);
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO products (
      name, code, category, version, billing_type, price, status, description, features,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.code,
      data.category,
      data.version,
      data.billingType,
      data.price,
      data.status,
      data.description,
      data.features,
      now(),
    ]
  );
  await logActivity(req, "Create", "Products", `Created product ${data.name}`);
  res.status(201).json({ success: true, data: toJson(await findRow(formatId(result.insertId, "PRD"))) });
});

// PUT /api/products/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE products SET
      name = ?, code = ?, category = ?, version = ?, billing_type = ?, price = ?,
      status = ?, description = ?, features = ?
    WHERE id = ?`,
    [
      data.name,
      data.code,
      data.category,
      data.version,
      data.billingType,
      data.price,
      data.status,
      data.description,
      data.features,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Products", `Updated product ${data.name}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/products/:id/status   body: { status }
router.patch("/:id/status", async (req, res) => {
  const row = await findRow(req.params.id);
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  await db.query("UPDATE products SET status = ? WHERE id = ?", [status, row.id]);
  await logActivity(req, "Update", "Products", `Changed product ${row.name} status to ${status}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/products/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM products WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Products", `Deleted product ${row.name}`);
  res.json({ success: true });
});

module.exports = router;
