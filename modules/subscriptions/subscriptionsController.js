
const db = require("../../lib/db");
const v = require("../../lib/validate");
const { logActivity } = require("../../lib/activity");
const { HttpError } = require("../../lib/utils");
const model = require("./subscriptionsModel");

const BILLING_CYCLE_OPTIONS = [
  "Monthly",
  "Quarterly",
  "Yearly",
  "One Time",
];

const PAYMENT_STATUS_OPTIONS = ["Paid", "Pending", "Failed"];

const STATUS_OPTIONS = [
  "Trial",
  "Active",
  "Past Due",
  "Paused",
  "Cancelled",
  "Expired",
];

function readBody(body = {}) {
  const data = {
    subscriptionId: v.text(body, "subscriptionId", "Subscription ID", {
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
    plan: v.text(body, "plan", "Plan", {
      required: true,
      max: 100,
    }),
    billingCycle: v.oneOf(
      body,
      "billingCycle",
      "Billing cycle",
      BILLING_CYCLE_OPTIONS,
      "Monthly"
    ),
    amount: v.money(body, "amount", "Subscription amount", {
      required: true,
    }),
    startDate: v.date(body, "startDate", "Start date", {
      required: true,
    }),
    endDate: v.date(body, "endDate", "End date", {
      required: true,
    }),
    renewalDate: v.date(body, "renewalDate", "Renewal date"),
    paymentStatus: v.oneOf(
      body,
      "paymentStatus",
      "Payment status",
      PAYMENT_STATUS_OPTIONS,
      "Pending"
    ),
    status: v.oneOf(
      body,
      "status",
      "Status",
      STATUS_OPTIONS,
      "Trial"
    ),
    notes: v.text(body, "notes", "Notes", { max: 5000 }),
  };

  if (data.endDate < data.startDate) {
    throw new HttpError(400, "End date cannot be earlier than start date.");
  }

  if (data.renewalDate && data.renewalDate < data.startDate) {
    throw new HttpError(
      400,
      "Renewal date cannot be earlier than start date."
    );
  }

  return data;
}

function handleError(next, error) {
  next(error);
}

async function getAll(req, res, next) {
  try {
    const data = await model.getAll();
    res.json({ success: true, data });
  } catch (error) {
    handleError(next, error);
  }
}

async function getById(req, res, next) {
  try {
    const data = await model.getById(req.params.id);
    res.json({ success: true, data });
  } catch (error) {
    handleError(next, error);
  }
}

async function create(req, res, next) {
  try {
    const data = readBody(req.body);
    const subscription = await model.create(data);

    await logActivity(
      req,
      "Create",
      "Subscriptions",
      `Created subscription ${data.subscriptionId}`
    );

    res.status(201).json({ success: true, data: subscription });
  } catch (error) {
    handleError(next, error);
  }
}

async function update(req, res, next) {
  try {
    const data = readBody(req.body);
    const subscription = await model.update(req.params.id, data);

    await logActivity(
      req,
      "Update",
      "Subscriptions",
      `Updated subscription ${data.subscriptionId}`
    );

    res.json({ success: true, data: subscription });
  } catch (error) {
    handleError(next, error);
  }
}

async function updateStatus(req, res, next) {
  try {
    const status = v.oneOf(
      req.body,
      "status",
      "Status",
      STATUS_OPTIONS
    );

    const existing = await model.findRow(req.params.id);
    const data = await model.updateStatus(req.params.id, status);

    await logActivity(
      req,
      "Update",
      "Subscriptions",
      `Changed subscription ${existing.subscription_id} status to ${status}`
    );

    res.json({ success: true, data });
  } catch (error) {
    handleError(next, error);
  }
}

async function updatePaymentStatus(req, res, next) {
  try {
    const paymentStatus = v.oneOf(
      req.body,
      "paymentStatus",
      "Payment status",
      PAYMENT_STATUS_OPTIONS
    );

    const existing = await model.findRow(req.params.id);
    const data = await model.updatePaymentStatus(
      req.params.id,
      paymentStatus
    );

    await logActivity(
      req,
      "Update",
      "Subscriptions",
      `Changed payment status of ${existing.subscription_id} to ${paymentStatus}`
    );

    res.json({ success: true, data });
  } catch (error) {
    handleError(next, error);
  }
}

async function remove(req, res, next) {
  try {
    const existing = await model.remove(req.params.id);

    await logActivity(
      req,
      "Delete",
      "Subscriptions",
      `Deleted subscription ${existing.subscription_id}`
    );

    res.json({ success: true });
  } catch (error) {
    handleError(next, error);
  }
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  updatePaymentStatus,
  remove,
};
