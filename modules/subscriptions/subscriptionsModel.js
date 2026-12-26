
const db = require("../../lib/db");
const { HttpError, parseId } = require("../../lib/utils");

const BILLING_CYCLES = ["Monthly", "Quarterly", "Yearly", "One Time"];

const PAYMENT_STATUSES = ["Paid", "Pending", "Failed"];

const SUBSCRIPTION_STATUSES = [
  "Trial",
  "Active",
  "Past Due",
  "Paused",
  "Cancelled",
  "Expired",
];

function dateOnly(value) {
  if (!value) return "";

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  return String(value).slice(0, 10);
}

function toJson(row) {
  return {
    id: row.id,
    subscriptionId: row.subscription_code,
    client: row.client_name,
    tenantId: row.tenant_id,
    projectId: row.project_id,
    product: row.product_name,
    plan: row.plan_name,
    billingCycle: row.billing_cycle,
    amount: String(row.amount),
    startDate: dateOnly(row.start_date),
    endDate: dateOnly(row.end_date),
    renewalDate: dateOnly(row.renewal_date),
    paymentStatus: row.payment_status,
    status: row.status,
    notes: row.notes || "",
    createdAt: row.created_at,
  };
}

async function findRow(id) {
  const subscriptionId = parseId(id);

  const rows = await db.query(
    `SELECT
       s.*,
       t.company_name AS client_name,
       p.name AS product_name
     FROM sa_subscriptions s
     JOIN tenants t ON t.id = s.tenant_id
     JOIN sa_projects p ON p.id = s.project_id
     WHERE s.id = ?
     LIMIT 1`,
    [subscriptionId]
  );

  if (!rows[0]) {
    throw new HttpError(404, "Subscription not found.");
  }

  return rows[0];
}

async function resolveProject(data) {
  const rows = data.projectId
    ? await db.query(
        `SELECT id, name, status
         FROM sa_projects
         WHERE id = ?
         LIMIT 1`,
        [parseId(data.projectId)]
      )
    : await db.query(
        `SELECT id, name, status
         FROM sa_projects
         WHERE name = ?
         LIMIT 2`,
        [data.product]
      );

  if (!rows.length) {
    throw new HttpError(
      400,
      "Selected Super Admin project was not found."
    );
  }

  if (rows.length > 1) {
    throw new HttpError(
      409,
      "Multiple projects have this name. Send projectId."
    );
  }

  if (rows[0].status !== "Active") {
    throw new HttpError(
      400,
      "The selected project is inactive."
    );
  }

  return rows[0];
}

async function resolveTenant(client, tenantId) {
  let rows;

  if (tenantId) {
    rows = await db.query(
      `SELECT id, company_name, status
       FROM tenants
       WHERE id = ?
       LIMIT 1`,
      [parseId(tenantId)]
    );
  } else {
    rows = await db.query(
      `SELECT id, company_name, status
       FROM tenants
       WHERE company_name = ?
       LIMIT 2`,
      [client]
    );
  }

  if (!rows.length) {
    throw new HttpError(
      400,
      "Client company was not found in the tenants table."
    );
  }

  if (rows.length > 1) {
    throw new HttpError(
      409,
      "Multiple companies have this name. Send tenantId."
    );
  }

  return rows[0];
}

async function resolveReferences(data) {
  const project = await resolveProject(data);
  const tenant = await resolveTenant(data.client, data.tenantId);

  return { project, tenant };
}

async function checkDuplicates(
  subscriptionCode,
  projectId,
  currentId = 0
) {
  const rows = await db.query(
    `SELECT id
     FROM sa_subscriptions
     WHERE project_id = ?
       AND subscription_code = ?
       AND id <> ?
     LIMIT 1`,
    [projectId, subscriptionCode, currentId]
  );

  if (rows[0]) {
    throw new HttpError(
      409,
      "This subscription ID already exists in this project."
    );
  }
}

async function getAll() {
  const rows = await db.query(
    `SELECT
       s.*,
       t.company_name AS client_name,
       p.name AS product_name
     FROM sa_subscriptions s
     JOIN tenants t ON t.id = s.tenant_id
     JOIN sa_projects p ON p.id = s.project_id
     ORDER BY s.id DESC`
  );

  return rows.map(toJson);
}

async function getById(id) {
  return toJson(await findRow(id));
}

async function create(data) {
  const { project, tenant } = await resolveReferences(data);

  await checkDuplicates(data.subscriptionId, project.id);

  const result = await db.query(
    `INSERT INTO sa_subscriptions (
       project_id,
       tenant_id,
       subscription_code,
       plan_name,
       billing_cycle,
       amount,
       start_date,
       end_date,
       renewal_date,
       payment_status,
       status,
       notes
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      project.id,
      tenant.id,
      data.subscriptionId,
      data.plan,
      data.billingCycle,
      data.amount,
      data.startDate,
      data.endDate,
      data.renewalDate || null,
      data.paymentStatus,
      data.status,
      data.notes || null,
    ]
  );

  return toJson(await findRow(result.insertId));
}

async function update(id, data) {
  const existing = await findRow(id);

  const { project, tenant } = await resolveReferences(data);

  await checkDuplicates(
    data.subscriptionId,
    project.id,
    existing.id
  );

  await db.query(
    `UPDATE sa_subscriptions
     SET project_id = ?,
         tenant_id = ?,
         subscription_code = ?,
         plan_name = ?,
         billing_cycle = ?,
         amount = ?,
         start_date = ?,
         end_date = ?,
         renewal_date = ?,
         payment_status = ?,
         status = ?,
         notes = ?
     WHERE id = ?`,
    [
      project.id,
      tenant.id,
      data.subscriptionId,
      data.plan,
      data.billingCycle,
      data.amount,
      data.startDate,
      data.endDate,
      data.renewalDate || null,
      data.paymentStatus,
      data.status,
      data.notes || null,
      existing.id,
    ]
  );

  return toJson(await findRow(existing.id));
}

async function updateStatus(id, status) {
  const existing = await findRow(id);

  if (!SUBSCRIPTION_STATUSES.includes(status)) {
    throw new HttpError(400, "Invalid subscription status.");
  }

  await db.query(
    "UPDATE sa_subscriptions SET status = ? WHERE id = ?",
    [status, existing.id]
  );

  return toJson(await findRow(existing.id));
}

async function updatePaymentStatus(id, paymentStatus) {
  const existing = await findRow(id);

  if (!PAYMENT_STATUSES.includes(paymentStatus)) {
    throw new HttpError(400, "Invalid payment status.");
  }

  await db.query(
    "UPDATE sa_subscriptions SET payment_status = ? WHERE id = ?",
    [paymentStatus, existing.id]
  );

  return toJson(await findRow(existing.id));
}

async function remove(id) {
  const existing = await findRow(id);

  await db.query(
    "DELETE FROM sa_subscriptions WHERE id = ?",
    [existing.id]
  );

  return existing;
}

module.exports = {
  getAll,
  getById,
  findRow,
  create,
  update,
  updateStatus,
  updatePaymentStatus,
  remove,
  BILLING_CYCLES,
  PAYMENT_STATUSES,
  SUBSCRIPTION_STATUSES,
};
