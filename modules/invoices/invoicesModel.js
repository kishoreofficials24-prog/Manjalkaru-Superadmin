
const db = require("../../lib/db");
const { HttpError, parseId } = require("../../lib/utils");

async function findById(id) {
  const invoiceId = parseId(id);
  const [row] = await db.query(
    "SELECT * FROM invoices WHERE id = ?",
    [invoiceId]
  );

  if (!row) {
    throw new HttpError(404, "Invoice not found.");
  }

  return row;
}

async function findByInvoiceNo(invoiceNo, currentId = 0) {
  const [row] = await db.query(
    "SELECT id FROM invoices WHERE invoice_no = ? AND id <> ?",
    [invoiceNo, currentId]
  );

  return row || null;
}

async function getAll() {
  return db.query("SELECT * FROM invoices ORDER BY id DESC");
}

async function create(data, createdAt) {
  const result = await db.query(
    `INSERT INTO invoices (
      invoice_no, client, product, invoice_date, due_date,
      subtotal, discount, tax_rate, paid_amount,
      payment_method, payment_reference, status, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.invoiceNo,
      data.client,
      data.product,
      data.invoiceDate,
      data.dueDate,
      data.subtotal,
      data.discount,
      data.taxRate,
      data.paidAmount,
      data.paymentMethod,
      data.paymentReference,
      data.status,
      data.notes,
      createdAt,
    ]
  );

  return findById(result.insertId);
}

async function update(id, data) {
  const invoice = await findById(id);

  await db.query(
    `UPDATE invoices SET
      invoice_no = ?, client = ?, product = ?,
      invoice_date = ?, due_date = ?, subtotal = ?,
      discount = ?, tax_rate = ?, paid_amount = ?,
      payment_method = ?, payment_reference = ?,
      status = ?, notes = ?
    WHERE id = ?`,
    [
      data.invoiceNo,
      data.client,
      data.product,
      data.invoiceDate,
      data.dueDate,
      data.subtotal,
      data.discount,
      data.taxRate,
      data.paidAmount,
      data.paymentMethod,
      data.paymentReference,
      data.status,
      data.notes,
      invoice.id,
    ]
  );

  return findById(invoice.id);
}

async function getPayments(invoiceId) {
  const invoice = await findById(invoiceId);

  const rows = await db.query(
    `SELECT id, amount, method, reference, payment_date
     FROM invoice_payments
     WHERE invoice_id = ?
     ORDER BY id`,
    [invoice.id]
  );

  return rows;
}

async function recordPayment(id, payment, helpers) {
  const invoiceId = parseId(id);

  await db.transaction(async (tx) => {
    const [invoice] = await tx.query(
      "SELECT * FROM invoices WHERE id = ? FOR UPDATE",
      [invoiceId]
    );

    if (!invoice) {
      throw new HttpError(404, "Invoice not found.");
    }

    if (invoice.status === "Cancelled") {
      throw new HttpError(
        400,
        "Payment cannot be recorded on a cancelled invoice."
      );
    }

    const total = helpers.invoiceTotal(
      Number(invoice.subtotal),
      Number(invoice.discount),
      Number(invoice.tax_rate)
    );

    const paid = helpers.roundMoney(
      Number(invoice.paid_amount) + payment.amount
    );

    if (paid > total) {
      throw new HttpError(
        400,
        "Payment cannot exceed the outstanding balance."
      );
    }

    await tx.query(
      `INSERT INTO invoice_payments (
        invoice_id, amount, method, reference, payment_date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        invoiceId,
        payment.amount,
        payment.method,
        payment.reference,
        payment.date,
        helpers.now(),
      ]
    );

    await tx.query(
      `UPDATE invoices
       SET paid_amount = ?, payment_method = ?,
           payment_reference = ?, status = ?
       WHERE id = ?`,
      [
        paid,
        payment.method,
        payment.reference,
        helpers.invoiceStatus(paid, total, invoice.due_date),
        invoiceId,
      ]
    );
  });

  return findById(invoiceId);
}

async function remove(id) {
  const invoice = await findById(id);

  await db.query("DELETE FROM invoices WHERE id = ?", [invoice.id]);

  return invoice;
}

module.exports = {
  query(sql, params = []) {
    return db.query(sql, params);
  },
  transaction(work) {
    return db.transaction(work);
  },
  findById,
  findByInvoiceNo,
  getAll,
  create,
  update,
  getPayments,
  recordPayment,
  remove,
};
