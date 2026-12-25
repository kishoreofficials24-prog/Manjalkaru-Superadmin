
const model = require("./invoicesModel");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const {
  HttpError,
  parseId,
  formatDate,
  now,
  today,
  roundMoney,
} = require("../../lib/utils");

const STATUS_OPTIONS = [
  "Paid",
  "Partial",
  "Pending",
  "Overdue",
  "Cancelled",
];

const PAYMENT_METHODS = [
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
    id: row.id,
    invoiceNo: row.invoice_no,
    client: row.client,
    product: row.product,
    invoiceDate: row.invoice_date,
    dueDate: row.due_date,
    subtotal: row.subtotal,
    discount: row.discount,
    taxRate: row.tax_rate,
    paidAmount: row.paid_amount,
    paymentMethod: row.payment_method,
    paymentReference: row.payment_reference,
    status: row.status,
    notes: row.notes || "",
    createdAt: formatDate(row.created_at),
  };
}

function invoiceTotal(subtotal, discount, taxRate) {
  return roundMoney(
    (Number(subtotal) - Number(discount)) *
      (1 + Number(taxRate) / 100)
  );
}

function invoiceStatus(paid, total, dueDate) {
  if (Number(paid) >= total) return "Paid";
  if (Number(paid) > 0) return "Partial";
  return String(dueDate).slice(0, 10) < today()
    ? "Overdue"
    : "Pending";
}

function readBody(body = {}) {
  const data = {
    invoiceNo: v.text(body, "invoiceNo", "Invoice number", {
      required: true,
      max: 60,
    }),
    client: v.text(body, "client", "Client", {
      required: true,
      max: 150,
    }),
    product: v.text(body, "product", "Product", {
      required: true,
      max: 150,
    }),
    invoiceDate: v.date(body, "invoiceDate", "Invoice date", {
      required: true,
    }),
    dueDate: v.date(body, "dueDate", "Due date", {
      required: true,
    }),
    subtotal: v.money(body, "subtotal", "Subtotal", {
      required: true,
    }),
    discount: v.money(body, "discount", "Discount"),
    taxRate: v.money(body, "taxRate", "Tax rate"),
    paidAmount: v.money(body, "paidAmount", "Paid amount"),
    paymentMethod:
      v.text(body, "paymentMethod", "Payment method", {
        max: 40,
      }) || "Bank Transfer",
    paymentReference: v.text(
      body,
      "paymentReference",
      "Payment reference",
      { max: 150 }
    ),
    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Pending"
    ),
    notes: v.text(body, "notes", "Notes", { max: 5000 }),
  };

  if (
    data.subtotal <= 0 ||
    data.discount > data.subtotal ||
    data.taxRate > 100
  ) {
    throw new HttpError(
      400,
      "Please enter valid amounts, discount and tax percentage."
    );
  }

  if (data.dueDate < data.invoiceDate) {
    throw new HttpError(
      400,
      "Due date cannot be earlier than invoice date."
    );
  }

  const total = invoiceTotal(
    data.subtotal,
    data.discount,
    data.taxRate
  );

  if (data.paidAmount > total) {
    throw new HttpError(
      400,
      "Paid amount cannot exceed the invoice total."
    );
  }

  if (data.status !== "Cancelled") {
    data.status = invoiceStatus(
      data.paidAmount,
      total,
      data.dueDate
    );
  }

  return data;
}

async function checkDuplicates(data, currentId = 0) {
  const existing = await model.findByInvoiceNo(
    data.invoiceNo,
    currentId
  );

  if (existing) {
    throw new HttpError(
      409,
      "This invoice number already exists."
    );
  }
}

const getAll = asyncHandler(async (req, res) => {
  const rows = await model.getAll();

  res.json({
    success: true,
    data: rows.map(toJson),
  });
});

const getById = asyncHandler(async (req, res) => {
  const row = await model.findById(req.params.id);

  res.json({
    success: true,
    data: toJson(row),
  });
});

const create = asyncHandler(async (req, res) => {
  const data = readBody(req.body);

  await checkDuplicates(data);

  const row = await model.create(data, now());

  await logActivity(
    req,
    "Create",
    "Payments & Invoices",
    `Created invoice ${data.invoiceNo}`
  );

  res.status(201).json({
    success: true,
    data: toJson(row),
  });
});

const update = asyncHandler(async (req, res) => {
  const current = await model.findById(req.params.id);
  const data = readBody(req.body);

  await checkDuplicates(data, current.id);

  const row = await model.update(current.id, data);

  await logActivity(
    req,
    "Update",
    "Payments & Invoices",
    `Updated invoice ${data.invoiceNo}`
  );

  res.json({
    success: true,
    data: toJson(row),
  });
});

const getPayments = asyncHandler(async (req, res) => {
  const rows = await model.getPayments(req.params.id);

  res.json({
    success: true,
    data: rows.map((item) => ({
      id: item.id,
      amount: item.amount,
      method: item.method,
      reference: item.reference,
      date: item.payment_date,
    })),
  });
});

const recordPayment = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);

  const amount = v.money(
    req.body,
    "amount",
    "Payment amount",
    { required: true }
  );

  const method = v.oneOf(
    req.body,
    "method",
    "Payment method",
    PAYMENT_METHODS
  );

  const reference = v.text(
    req.body,
    "reference",
    "Payment reference",
    { max: 150 }
  );

  const date = v.date(
    req.body,
    "date",
    "Payment date",
    { required: true }
  );

  if (amount <= 0) {
    throw new HttpError(400, "Enter a valid payment amount.");
  }

  const row = await model.recordPayment(
    id,
    { amount, method, reference, date },
    { invoiceTotal, invoiceStatus, roundMoney, now }
  );

  const saved = toJson(row);

  await logActivity(
    req,
    "Update",
    "Payments & Invoices",
    `Recorded payment of ${amount} on ${saved.invoiceNo}`
  );

  res.status(201).json({
    success: true,
    data: saved,
  });
});

const remove = asyncHandler(async (req, res) => {
  const row = await model.remove(req.params.id);

  await logActivity(
    req,
    "Delete",
    "Payments & Invoices",
    `Deleted invoice ${row.invoice_no}`
  );

  res.json({ success: true });
});

module.exports = {
  asyncHandler,
  getAll,
  getById,
  create,
  update,
  getPayments,
  recordPayment,
  remove,
};
