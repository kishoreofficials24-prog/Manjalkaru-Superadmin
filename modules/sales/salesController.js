
const salesModel = require("./salesModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  formatId,
  formatDate,
  roundMoney,
} = require("../../lib/utils");

const PAYMENT_STATUS_OPTIONS = [
  "Pending",
  "Partial",
  "Paid",
  "Overdue",
];

const SALE_STATUS_OPTIONS = [
  "Draft",
  "Confirmed",
  "Cancelled",
];

const PAYMENT_METHOD_OPTIONS = [
  "Bank Transfer",
  "UPI",
  "Cash",
  "Cheque",
  "Card",
  "Other",
];

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function toJson(row) {
  return {
    id: formatId(row.id, "SAL"),
    client: row.client,
    product: row.product,
    saleDate: row.sale_date,
    amount: row.amount,
    discount: row.discount,
    paymentStatus: row.payment_status,
    saleStatus: row.sale_status,
    paymentMethod: row.payment_method,
    notes: row.notes || "",
    netAmount: row.net_amount,
    paidAmount: row.paid_amount,
    createdAt: formatDate(row.created_at),
  };
}

function readBody(body = {}, existing = null) {
  const data = {
    client: v.text(body, "client", "Client company", {
      required: true,
      max: 150,
    }),

    product: v.text(body, "product", "Product", {
      required: true,
      max: 150,
    }),

    saleDate: v.date(body, "saleDate", "Sale date", {
      required: true,
    }),

    amount: v.money(body, "amount", "Sale amount", {
      required: true,
    }),

    discount: v.money(body, "discount", "Discount"),

    paymentStatus: v.oneOf(
      body,
      "paymentStatus",
      "Payment status",
      PAYMENT_STATUS_OPTIONS,
      "Pending"
    ),

    saleStatus: v.oneOf(
      body,
      "saleStatus",
      "Sale status",
      SALE_STATUS_OPTIONS,
      "Draft"
    ),

    paymentMethod: v.oneOf(
      body,
      "paymentMethod",
      "Payment method",
      PAYMENT_METHOD_OPTIONS,
      "Bank Transfer"
    ),

    notes: v.text(body, "notes", "Notes", {
      max: 5000,
    }),
  };

  if (data.amount <= 0) {
    throw new HttpError(
      400,
      "Enter a valid sale amount greater than zero."
    );
  }

  if (data.discount > data.amount) {
    throw new HttpError(
      400,
      "Discount must be between zero and the sale amount."
    );
  }

  // Calculate these values on the server, never trust the client.
  data.netAmount = roundMoney(
    data.amount - data.discount
  );

  if (data.paymentStatus === "Paid") {
    data.paidAmount = data.netAmount;
  } else if (data.paymentStatus === "Partial") {
    data.paidAmount = Math.min(
      Number(existing?.paid_amount || 0),
      data.netAmount
    );
  } else {
    data.paidAmount = 0;
  }

  return data;
}

// GET /api/sales
const getAll = asyncHandler(async (req, res) => {
  const rows = await salesModel.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
});

// GET /api/sales/:id
const getById = asyncHandler(async (req, res) => {
  const row = await salesModel.findById(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
});

// POST /api/sales
const create = asyncHandler(async (req, res) => {
  const data = readBody(req.body);

  const row = await salesModel.create(data);

  await logActivity(
    req,
    "Create",
    "Sales",
    `Created sale ${data.client}`
  );

  res.status(201).json({
    success: true,
    data: toJson(row),
  });
});

// PUT /api/sales/:id
const update = asyncHandler(async (req, res) => {
  const existing = await salesModel.findById(req.params.id);
  const data = readBody(req.body, existing);

  const row = await salesModel.update(
    req.params.id,
    data
  );

  await logActivity(
    req,
    "Update",
    "Sales",
    `Updated sale ${data.client}`
  );

  res.json({
    success: true,
    data: toJson(row),
  });
});

// PATCH /api/sales/:id/mark-paid
const markPaid = asyncHandler(async (req, res) => {
  const existing = await salesModel.findById(req.params.id);

  if (existing.sale_status === "Cancelled") {
    throw new HttpError(
      400,
      "A cancelled sale cannot be marked as paid."
    );
  }

  const row = await salesModel.markPaid(req.params.id);

  await logActivity(
    req,
    "Update",
    "Sales",
    `Marked sale ${toJson(row).id} as paid`
  );

  res.json({
    success: true,
    data: toJson(row),
  });
});

// DELETE /api/sales/:id
const remove = asyncHandler(async (req, res) => {
  const row = await salesModel.remove(req.params.id);

  await logActivity(
    req,
    "Delete",
    "Sales",
    `Deleted sale ${row.client}`
  );

  res.json({ success: true });
});

module.exports = {
  asyncHandler,
  getAll,
  getById,
  create,
  update,
  markPaid,
  remove,
};
