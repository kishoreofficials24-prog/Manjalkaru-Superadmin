
import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  Receipt,
  IndianRupee,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  FileText,
  Download,
  Copy,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import "./PaymentsInvoices.css";

const initialInvoices = [
  {
    id: 1,
    invoiceNo: "MK-INV-2026-001",
    client: "SEYAL CHITS",
    product: "SEYAL Payment Verification",
    invoiceDate: "2026-11-01",
    dueDate: "2026-11-15",
    subtotal: 25000,
    discount: 1000,
    taxRate: 18,
    paidAmount: 28320,
    paymentMethod: "Bank Transfer",
    paymentReference: "NEFT123456",
    status: "Paid",
    notes: "Annual software subscription",
  },
  {
    id: 2,
    invoiceNo: "MK-INV-2026-002",
    client: "ABC Finance",
    product: "Business Management",
    invoiceDate: "2026-11-20",
    dueDate: "2026-12-10",
    subtotal: 18000,
    discount: 0,
    taxRate: 18,
    paidAmount: 10000,
    paymentMethod: "UPI",
    paymentReference: "UPI987654",
    status: "Partial",
    notes: "First instalment received",
  },
  {
    id: 3,
    invoiceNo: "MK-INV-2026-003",
    client: "XYZ Finance",
    product: "Business Management",
    invoiceDate: "2026-10-01",
    dueDate: "2026-10-15",
    subtotal: 12000,
    discount: 0,
    taxRate: 18,
    paidAmount: 0,
    paymentMethod: "Not received",
    paymentReference: "",
    status: "Overdue",
    notes: "",
  },
];

const emptyForm = {
  invoiceNo: "",
  client: "",
  product: "",
  invoiceDate: "",
  dueDate: "",
  subtotal: "",
  discount: "0",
  taxRate: "18",
  paidAmount: "0",
  paymentMethod: "Bank Transfer",
  paymentReference: "",
  status: "Pending",
  notes: "",
};

const products = [
  "SEYAL Payment Verification",
  "Business Management",
];

const paymentMethods = [
  "Bank Transfer",
  "UPI",
  "Cash",
  "Cheque",
  "Card",
  "Other",
];

const statusOptions = [
  "Paid",
  "Partial",
  "Pending",
  "Overdue",
  "Cancelled",
];

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const calculateInvoice = (invoice) => {
  const subtotal = Number(invoice.subtotal) || 0;
  const discount = Number(invoice.discount) || 0;
  const taxRate = Number(invoice.taxRate) || 0;

  const taxableAmount = Math.max(0, subtotal - discount);
  const taxAmount = taxableAmount * (taxRate / 100);
  const total = taxableAmount + taxAmount;
  const paid = Number(invoice.paidAmount) || 0;
  const balance = Math.max(0, total - paid);

  return { subtotal, discount, taxableAmount, taxAmount, total, paid, balance };
};

const getEffectiveStatus = (invoice) => {
  if (invoice.status === "Cancelled") return "Cancelled";

  const totals = calculateInvoice(invoice);

  if (totals.balance <= 0 && totals.total > 0) return "Paid";

  if (totals.paid > 0) return "Partial";

  if (invoice.dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(`${invoice.dueDate}T00:00:00`);
    if (due < today) return "Overdue";
  }

  return "Pending";
};

const generateInvoiceNo = (count) =>
  `MK-INV-${new Date().getFullYear()}-${String(count + 1).padStart(3, "0")}`;

function PaymentsInvoices() {
  const [invoices, setInvoices] = useState(initialInvoices);
  const [activeTab, setActiveTab] = useState("invoices");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [methodFilter, setMethodFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const [viewInvoice, setViewInvoice] = useState(null);
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    method: "Bank Transfer",
    reference: "",
    date: new Date().toISOString().slice(0, 10),
  });
  const [paymentError, setPaymentError] = useState("");

  const summary = useMemo(() => {
    const activeInvoices = invoices.filter(
      (invoice) => invoice.status !== "Cancelled"
    );

    const totals = activeInvoices.map(calculateInvoice);

    return {
      invoiceCount: activeInvoices.length,
      billed: totals.reduce((sum, item) => sum + item.total, 0),
      collected: totals.reduce((sum, item) => sum + item.paid, 0),
      outstanding: totals.reduce((sum, item) => sum + item.balance, 0),
      overdue: activeInvoices
        .filter((invoice) => getEffectiveStatus(invoice) === "Overdue")
        .reduce((sum, invoice) => sum + calculateInvoice(invoice).balance, 0),
    };
  }, [invoices]);

  const filteredInvoices = invoices.filter((invoice) => {
    const text = search.toLowerCase();

    const matchesSearch = [
      invoice.invoiceNo,
      invoice.client,
      invoice.product,
      invoice.paymentReference,
    ].some((value) => (value || "").toLowerCase().includes(text));

    const matchesStatus =
      statusFilter === "All" || getEffectiveStatus(invoice) === statusFilter;

    const matchesMethod =
      methodFilter === "All" || invoice.paymentMethod === methodFilter;

    const matchesTab =
      activeTab === "invoices" ||
      (activeTab === "payments" &&
        calculateInvoice(invoice).paid > 0 &&
        invoice.status !== "Cancelled");

    return matchesSearch && matchesStatus && matchesMethod && matchesTab;
  });

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      invoiceNo: generateInvoiceNo(invoices.length),
      invoiceDate: new Date().toISOString().slice(0, 10),
    });
    setError("");
    setShowModal(true);
  };

  const openEditModal = (invoice) => {
    setEditingId(invoice.id);
    setForm({
      invoiceNo: invoice.invoiceNo,
      client: invoice.client,
      product: invoice.product,
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate,
      subtotal: String(invoice.subtotal),
      discount: String(invoice.discount),
      taxRate: String(invoice.taxRate),
      paidAmount: String(invoice.paidAmount),
      paymentMethod: invoice.paymentMethod,
      paymentReference: invoice.paymentReference || "",
      status: invoice.status,
      notes: invoice.notes || "",
    });
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const saveInvoice = (event) => {
    event.preventDefault();

    if (
      !form.invoiceNo.trim() ||
      !form.client.trim() ||
      !form.product ||
      !form.invoiceDate ||
      !form.dueDate ||
      form.subtotal === ""
    ) {
      setError("Please complete all required fields.");
      return;
    }

    const subtotal = Number(form.subtotal);
    const discount = Number(form.discount);
    const taxRate = Number(form.taxRate);
    const paidAmount = Number(form.paidAmount);

    if (
      !Number.isFinite(subtotal) ||
      subtotal <= 0 ||
      !Number.isFinite(discount) ||
      discount < 0 ||
      discount > subtotal ||
      !Number.isFinite(taxRate) ||
      taxRate < 0 ||
      taxRate > 100 ||
      !Number.isFinite(paidAmount) ||
      paidAmount < 0
    ) {
      setError("Please enter valid amounts, discount and tax percentage.");
      return;
    }

    if (form.dueDate < form.invoiceDate) {
      setError("Due date cannot be earlier than invoice date.");
      return;
    }

    const calculatedTotal =
      (subtotal - discount) * (1 + taxRate / 100);

    if (paidAmount > calculatedTotal) {
      setError("Paid amount cannot exceed the invoice total.");
      return;
    }

    const duplicate = invoices.some(
      (invoice) =>
        invoice.invoiceNo.toLowerCase() ===
          form.invoiceNo.trim().toLowerCase() &&
        invoice.id !== editingId
    );

    if (duplicate) {
      setError("This invoice number already exists.");
      return;
    }

    let status = form.status;

    if (status !== "Cancelled") {
      if (paidAmount >= calculatedTotal) status = "Paid";
      else if (paidAmount > 0) status = "Partial";
      else if (form.dueDate < new Date().toISOString().slice(0, 10)) status = "Overdue";
      else status = "Pending";
    }

    const invoiceData = {
      ...form,
      invoiceNo: form.invoiceNo.trim(),
      client: form.client.trim(),
      subtotal,
      discount,
      taxRate,
      paidAmount,
      paymentReference: form.paymentReference.trim(),
      notes: form.notes.trim(),
      status,
    };

    if (editingId) {
      setInvoices((previous) =>
        previous.map((invoice) =>
          invoice.id === editingId
            ? { ...invoice, ...invoiceData }
            : invoice
        )
      );
    } else {
      setInvoices((previous) => [
        { ...invoiceData, id: Date.now() },
        ...previous,
      ]);
    }

    closeModal();
  };

  const deleteInvoice = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this invoice?"
    );

    if (!confirmed) return;

    setInvoices((previous) =>
      previous.filter((invoice) => invoice.id !== id)
    );

    if (viewInvoice?.id === id) setViewInvoice(null);
  };

  const openPaymentModal = (invoice) => {
    const totals = calculateInvoice(invoice);

    setPaymentInvoice(invoice);
    setPaymentForm({
      amount: totals.balance.toFixed(2),
      method: "Bank Transfer",
      reference: "",
      date: new Date().toISOString().slice(0, 10),
    });
    setPaymentError("");
  };

  const savePayment = (event) => {
    event.preventDefault();

    if (!paymentInvoice) return;

    const amount = Number(paymentForm.amount);
    const balance = calculateInvoice(paymentInvoice).balance;

    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError("Enter a valid payment amount.");
      return;
    }

    if (amount > balance) {
      setPaymentError("Payment cannot exceed the outstanding balance.");
      return;
    }

    setInvoices((previous) =>
      previous.map((invoice) => {
        if (invoice.id !== paymentInvoice.id) return invoice;

        const newPaidAmount = Number(invoice.paidAmount) + amount;
        const total = calculateInvoice(invoice).total;

        return {
          ...invoice,
          paidAmount: newPaidAmount,
          paymentMethod: paymentForm.method,
          paymentReference: paymentForm.reference.trim(),
          status: newPaidAmount >= total ? "Paid" : "Partial",
        };
      })
    );

    setViewInvoice((previous) => {
      if (!previous || previous.id !== paymentInvoice.id) return previous;

      const newPaidAmount = Number(previous.paidAmount) + amount;
      const total = calculateInvoice(previous).total;

      return {
        ...previous,
        paidAmount: newPaidAmount,
        paymentMethod: paymentForm.method,
        paymentReference: paymentForm.reference.trim(),
        status: newPaidAmount >= total ? "Paid" : "Partial",
      };
    });

    setPaymentInvoice(null);
    setPaymentError("");
  };

  const copyText = (value) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {
        window.prompt("Copy this value:", value);
      });
    } else {
      window.prompt("Copy this value:", value);
    }
  };

  const downloadInvoice = (invoice) => {
    const totals = calculateInvoice(invoice);

    const content = [
      "MANJALKARU",
      "INVOICE",
      "",
      `Invoice Number: ${invoice.invoiceNo}`,
      `Client: ${invoice.client}`,
      `Product: ${invoice.product}`,
      `Invoice Date: ${formatDate(invoice.invoiceDate)}`,
      `Due Date: ${formatDate(invoice.dueDate)}`,
      "",
      `Subtotal: ${currency(totals.subtotal)}`,
      `Discount: ${currency(totals.discount)}`,
      `Taxable Amount: ${currency(totals.taxableAmount)}`,
      `GST (${invoice.taxRate}%): ${currency(totals.taxAmount)}`,
      `Invoice Total: ${currency(totals.total)}`,
      `Amount Paid: ${currency(totals.paid)}`,
      `Balance Due: ${currency(totals.balance)}`,
      `Status: ${getEffectiveStatus(invoice)}`,
      `Payment Method: ${invoice.paymentMethod}`,
      `Payment Reference: ${invoice.paymentReference || "—"}`,
      "",
      `Notes: ${invoice.notes || "—"}`,
    ].join("\n");

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${invoice.invoiceNo}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="payments-page">
      <div className="payments-heading">
        <div>
          <span className="payments-eyebrow">FINANCE MANAGEMENT</span>
          <h1>Payments & Invoices</h1>
          <p>Track client invoices, collections and outstanding balances.</p>
        </div>

        <button className="payments-primary-btn" onClick={openAddModal}>
          <Plus size={18} /> Create Invoice
        </button>
      </div>

      <div className="payments-stats">
        <div className="payments-stat-card">
          <div className="payments-stat-icon neutral"><Receipt size={20} /></div>
          <div><span>Total Invoices</span><h2>{summary.invoiceCount}</h2></div>
        </div>
        <div className="payments-stat-card">
          <div className="payments-stat-icon gold"><IndianRupee size={20} /></div>
          <div><span>Total Billed</span><h2>{currency(summary.billed)}</h2></div>
        </div>
        <div className="payments-stat-card">
          <div className="payments-stat-icon green"><CheckCircle2 size={20} /></div>
          <div><span>Collected</span><h2>{currency(summary.collected)}</h2></div>
        </div>
        <div className="payments-stat-card">
          <div className="payments-stat-icon red"><Clock3 size={20} /></div>
          <div><span>Outstanding</span><h2>{currency(summary.outstanding)}</h2></div>
        </div>
        <div className="payments-stat-card">
          <div className="payments-stat-icon orange"><AlertTriangle size={20} /></div>
          <div><span>Overdue</span><h2>{currency(summary.overdue)}</h2></div>
        </div>
      </div>

      <div className="payments-tab-toolbar">
        <div className="payments-tabs">
          <button
            className={activeTab === "invoices" ? "active" : ""}
            onClick={() => setActiveTab("invoices")}
          >
            <FileText size={16} /> All Invoices
          </button>
          <button
            className={activeTab === "payments" ? "active" : ""}
            onClick={() => setActiveTab("payments")}
          >
            <CreditCard size={16} /> Payment Records
          </button>
        </div>
      </div>

      <div className="payments-toolbar">
        <div className="payments-search">
          <Search size={18} />
          <input
            placeholder="Search invoice number, client or product..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="All">All Statuses</option>
          {statusOptions.map((status) => <option key={status}>{status}</option>)}
        </select>

        <select value={methodFilter} onChange={(event) => setMethodFilter(event.target.value)}>
          <option value="All">All Payment Methods</option>
          {paymentMethods.map((method) => <option key={method}>{method}</option>)}
        </select>
      </div>

      <div className="payments-table-card">
        <div className="payments-section-heading">
          <div>
            <h3>{activeTab === "invoices" ? "Invoice Register" : "Payment Records"}</h3>
            <p>{filteredInvoices.length} records found</p>
          </div>
        </div>

        <div className="payments-table-wrap">
          <table className="payments-table">
            <thead>
              <tr>
                <th>INVOICE</th>
                <th>CLIENT / PRODUCT</th>
                <th>INVOICE DATE</th>
                <th>TOTAL</th>
                <th>PAID</th>
                <th>BALANCE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.length ? filteredInvoices.map((invoice) => {
                const totals = calculateInvoice(invoice);
                const status = getEffectiveStatus(invoice);

                return (
                  <tr key={invoice.id}>
                    <td>
                      <strong className="payments-invoice-no">{invoice.invoiceNo}</strong>
                      <span>Due {formatDate(invoice.dueDate)}</span>
                    </td>
                    <td>
                      <strong>{invoice.client}</strong>
                      <span>{invoice.product}</span>
                    </td>
                    <td>{formatDate(invoice.invoiceDate)}</td>
                    <td className="payments-amount">{currency(totals.total)}</td>
                    <td className="payments-collected">{currency(totals.paid)}</td>
                    <td className="payments-balance">{currency(totals.balance)}</td>
                    <td>
                      <span className={`payments-status ${status.toLowerCase()}`}>
                        {status}
                      </span>
                    </td>
                    <td>
                      <div className="payments-actions">
                        <button title="View invoice" onClick={() => setViewInvoice(invoice)}>
                          <Eye size={16} />
                        </button>
                        <button title="Edit invoice" onClick={() => openEditModal(invoice)}>
                          <Pencil size={16} />
                        </button>
                        {status !== "Paid" && status !== "Cancelled" && (
                          <button title="Record payment" onClick={() => openPaymentModal(invoice)}>
                            <IndianRupee size={16} />
                          </button>
                        )}
                        <button className="payments-delete-action" title="Delete invoice" onClick={() => deleteInvoice(invoice.id)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan="8" className="payments-empty">
                    <Receipt size={30} />
                    <strong>No records found</strong>
                    <span>Try another search or create a new invoice.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="payments-modal-overlay" onMouseDown={closeModal}>
          <div className="payments-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="payments-modal-header">
              <div>
                <h2>{editingId ? "Edit Invoice" : "Create New Invoice"}</h2>
                <p>Enter billing information and payment details.</p>
              </div>
              <button type="button" onClick={closeModal}><X size={20} /></button>
            </div>

            <form onSubmit={saveInvoice}>
              <div className="payments-form-section">
                <h3>Invoice Information</h3>
                <div className="payments-form-grid">
                  <label>
                    Invoice Number <span>*</span>
                    <input name="invoiceNo" value={form.invoiceNo} onChange={handleFormChange} required />
                  </label>

                  <label>
                    Client / Company <span>*</span>
                    <input name="client" value={form.client} onChange={handleFormChange} placeholder="Enter client name" required />
                  </label>

                  <label className="payments-full-width">
                    Product <span>*</span>
                    <select name="product" value={form.product} onChange={handleFormChange} required>
                      <option value="">Select product</option>
                      {products.map((product) => <option key={product}>{product}</option>)}
                    </select>
                  </label>

                  <label>
                    Invoice Date <span>*</span>
                    <input type="date" name="invoiceDate" value={form.invoiceDate} onChange={handleFormChange} required />
                  </label>

                  <label>
                    Due Date <span>*</span>
                    <input type="date" name="dueDate" value={form.dueDate} onChange={handleFormChange} required />
                  </label>
                </div>
              </div>

              <div className="payments-form-section">
                <h3>Amount & Tax Details</h3>
                <div className="payments-form-grid">
                  <label>
                    Subtotal (₹) <span>*</span>
                    <input type="number" min="0.01" step="0.01" name="subtotal" value={form.subtotal} onChange={handleFormChange} required />
                  </label>

                  <label>
                    Discount (₹)
                    <input type="number" min="0" step="0.01" name="discount" value={form.discount} onChange={handleFormChange} />
                  </label>

                  <label>
                    GST (%)
                    <input type="number" min="0" max="100" step="0.01" name="taxRate" value={form.taxRate} onChange={handleFormChange} />
                  </label>

                  <label>
                    Amount Already Paid (₹)
                    <input type="number" min="0" step="0.01" name="paidAmount" value={form.paidAmount} onChange={handleFormChange} />
                  </label>
                </div>

                <div className="payments-live-total">
                  <div><span>Taxable Amount</span><strong>{currency(Math.max(0, Number(form.subtotal || 0) - Number(form.discount || 0)))}</strong></div>
                  <div><span>GST Amount</span><strong>{currency(Math.max(0, Number(form.subtotal || 0) - Number(form.discount || 0)) * Number(form.taxRate || 0) / 100)}</strong></div>
                  <div><span>Invoice Total</span><strong>{currency(Math.max(0, (Number(form.subtotal || 0) - Number(form.discount || 0)) * (1 + Number(form.taxRate || 0) / 100)))}</strong></div>
                </div>
              </div>

              <div className="payments-form-section">
                <h3>Payment Information</h3>
                <div className="payments-form-grid">
                  <label>
                    Payment Method
                    <select name="paymentMethod" value={form.paymentMethod} onChange={handleFormChange}>
                      {paymentMethods.map((method) => <option key={method}>{method}</option>)}
                      <option>Not received</option>
                    </select>
                  </label>

                  <label>
                    Transaction Reference
                    <input name="paymentReference" value={form.paymentReference} onChange={handleFormChange} placeholder="UPI / NEFT / transaction ID" />
                  </label>

                  <label className="payments-full-width">
                    Notes
                    <textarea name="notes" value={form.notes} onChange={handleFormChange} rows="3" placeholder="Additional invoice notes..." />
                  </label>
                </div>
              </div>

              {error && <div className="payments-form-error">{error}</div>}

              <div className="payments-modal-footer">
                <button type="button" className="payments-cancel-btn" onClick={closeModal}>Cancel</button>
                <button type="submit" className="payments-primary-btn">
                  {editingId ? "Save Changes" : "Create Invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {paymentInvoice && (
        <div className="payments-modal-overlay" onMouseDown={() => setPaymentInvoice(null)}>
          <div className="payments-modal payments-payment-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="payments-modal-header">
              <div>
                <h2>Record Payment</h2>
                <p>{paymentInvoice.invoiceNo} · {paymentInvoice.client}</p>
              </div>
              <button type="button" onClick={() => setPaymentInvoice(null)}><X size={20} /></button>
            </div>

            <form onSubmit={savePayment}>
              <div className="payments-balance-banner">
                <span>Outstanding Balance</span>
                <strong>{currency(calculateInvoice(paymentInvoice).balance)}</strong>
              </div>

              <div className="payments-form-grid">
                <label className="payments-full-width">
                  Payment Amount (₹) <span>*</span>
                  <input
                    type="number"
                    min="0.01"
                    max={calculateInvoice(paymentInvoice).balance}
                    step="0.01"
                    value={paymentForm.amount}
                    onChange={(event) => setPaymentForm((previous) => ({ ...previous, amount: event.target.value }))}
                    required
                  />
                </label>

                <label>
                  Payment Method
                  <select
                    value={paymentForm.method}
                    onChange={(event) => setPaymentForm((previous) => ({ ...previous, method: event.target.value }))}
                  >
                    {paymentMethods.map((method) => <option key={method}>{method}</option>)}
                  </select>
                </label>

                <label>
                  Payment Date
                  <input
                    type="date"
                    value={paymentForm.date}
                    onChange={(event) => setPaymentForm((previous) => ({ ...previous, date: event.target.value }))}
                    required
                  />
                </label>

                <label className="payments-full-width">
                  Transaction Reference
                  <input
                    value={paymentForm.reference}
                    onChange={(event) => setPaymentForm((previous) => ({ ...previous, reference: event.target.value }))}
                    placeholder="Enter transaction reference"
                  />
                </label>
              </div>

              {paymentError && <div className="payments-form-error">{paymentError}</div>}

              <div className="payments-modal-footer">
                <button type="button" className="payments-cancel-btn" onClick={() => setPaymentInvoice(null)}>Cancel</button>
                <button type="submit" className="payments-primary-btn">Save Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewInvoice && (
        <div className="payments-modal-overlay" onMouseDown={() => setViewInvoice(null)}>
          <div className="payments-modal payments-detail-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="payments-modal-header">
              <div>
                <span className="payments-eyebrow">INVOICE DETAILS</span>
                <h2>{viewInvoice.invoiceNo}</h2>
                <p>{viewInvoice.client} · {viewInvoice.product}</p>
              </div>
              <button type="button" onClick={() => setViewInvoice(null)}><X size={20} /></button>
            </div>

            <div className="payments-detail-content">
              <div className="payments-detail-info">
                <div><span>Invoice Date</span><strong>{formatDate(viewInvoice.invoiceDate)}</strong></div>
                <div><span>Due Date</span><strong>{formatDate(viewInvoice.dueDate)}</strong></div>
                <div><span>Payment Method</span><strong>{viewInvoice.paymentMethod}</strong></div>
                <div><span>Transaction Reference</span><strong>{viewInvoice.paymentReference || "—"}</strong></div>
              </div>

              <div className="payments-detail-breakdown">
                <div><span>Subtotal</span><strong>{currency(calculateInvoice(viewInvoice).subtotal)}</strong></div>
                <div><span>Discount</span><strong>− {currency(calculateInvoice(viewInvoice).discount)}</strong></div>
                <div><span>Taxable Amount</span><strong>{currency(calculateInvoice(viewInvoice).taxableAmount)}</strong></div>
                <div><span>GST ({viewInvoice.taxRate}%)</span><strong>{currency(calculateInvoice(viewInvoice).taxAmount)}</strong></div>
                <div className="payments-detail-total"><span>Invoice Total</span><strong>{currency(calculateInvoice(viewInvoice).total)}</strong></div>
                <div><span>Amount Paid</span><strong className="payments-detail-paid">{currency(calculateInvoice(viewInvoice).paid)}</strong></div>
                <div className="payments-detail-balance"><span>Balance Due</span><strong>{currency(calculateInvoice(viewInvoice).balance)}</strong></div>
              </div>

              <div className="payments-detail-status">
                <span>Current Status</span>
                <span className={`payments-status ${getEffectiveStatus(viewInvoice).toLowerCase()}`}>
                  {getEffectiveStatus(viewInvoice)}
                </span>
              </div>

              {viewInvoice.notes && (
                <p className="payments-detail-notes">{viewInvoice.notes}</p>
              )}
            </div>

            <div className="payments-modal-footer payments-detail-footer">
              <button className="payments-cancel-btn" onClick={() => downloadInvoice(viewInvoice)}>
                <Download size={15} /> Export Invoice
              </button>
              <button className="payments-cancel-btn" onClick={() => copyText(viewInvoice.invoiceNo)}>
                <Copy size={15} /> Copy Number
              </button>
              {getEffectiveStatus(viewInvoice) !== "Paid" &&
                getEffectiveStatus(viewInvoice) !== "Cancelled" && (
                  <button className="payments-primary-btn" onClick={() => openPaymentModal(viewInvoice)}>
                    <IndianRupee size={15} /> Record Payment
                  </button>
                )}
              <button className="payments-primary-btn" onClick={() => openEditModal(viewInvoice)}>
                <Pencil size={15} /> Edit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PaymentsInvoices;
