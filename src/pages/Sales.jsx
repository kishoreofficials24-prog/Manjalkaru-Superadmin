
import React, { useMemo, useState } from "react";
import {
  Search,
  Plus,
  IndianRupee,
  TrendingUp,
  Clock,
  CheckCircle2,
  Eye,
  Pencil,
  Trash2,
  X,
  Building2,
  Package,
  CalendarDays,
  CreditCard,
  FileText,
} from "lucide-react";
import "./Sales.css";

const emptyForm = {
  client: "",
  product: "",
  saleDate: new Date().toISOString().slice(0, 10),
  amount: "",
  discount: "0",
  paymentStatus: "Pending",
  saleStatus: "Draft",
  paymentMethod: "Bank Transfer",
  notes: "",
};

function Sales() {
  const [sales, setSales] = useState([]);
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [saleFilter, setSaleFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const stats = useMemo(() => {
    const totalSales = sales
      .filter((sale) => sale.saleStatus === "Confirmed")
      .reduce((sum, sale) => sum + sale.netAmount, 0);

    const collected = sales
      .filter((sale) => sale.saleStatus === "Confirmed")
      .reduce((sum, sale) => sum + sale.paidAmount, 0);

    const pending = sales
      .filter((sale) => sale.saleStatus === "Confirmed")
      .reduce((sum, sale) => sum + Math.max(0, sale.netAmount - sale.paidAmount), 0);

    return {
      totalSales,
      collected,
      pending,
      count: sales.length,
    };
  }, [sales]);

  const filteredSales = useMemo(() => {
    const term = search.toLowerCase().trim();

    return sales.filter((sale) => {
      const matchesSearch = [
        sale.id,
        sale.client,
        sale.product,
        sale.paymentMethod,
      ].some((value) => value.toLowerCase().includes(term));

      const matchesPayment =
        paymentFilter === "All" || sale.paymentStatus === paymentFilter;

      const matchesSale =
        saleFilter === "All" || sale.saleStatus === saleFilter;

      return matchesSearch && matchesPayment && matchesSale;
    });
  }, [sales, search, paymentFilter, saleFilter]);

  const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (sale) => {
    setEditingId(sale.id);
    setForm({
      client: sale.client,
      product: sale.product,
      saleDate: sale.saleDate,
      amount: String(sale.amount),
      discount: String(sale.discount),
      paymentStatus: sale.paymentStatus,
      saleStatus: sale.saleStatus,
      paymentMethod: sale.paymentMethod,
      notes: sale.notes,
    });
    setError("");
    setSelectedSale(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (
      !form.client.trim() ||
      !form.product.trim() ||
      !form.saleDate ||
      form.amount === ""
    ) {
      setError("Please fill all required fields.");
      return;
    }

    const amount = Number(form.amount);
    const discount = Number(form.discount || 0);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid sale amount greater than zero.");
      return;
    }

    if (
      !Number.isFinite(discount) ||
      discount < 0 ||
      discount > amount
    ) {
      setError("Discount must be between zero and the sale amount.");
      return;
    }

    const netAmount = amount - discount;

    if (editingId) {
      setSales((previous) =>
        previous.map((sale) => {
          if (sale.id !== editingId) return sale;

          const paidAmount =
            form.paymentStatus === "Paid"
              ? netAmount
              : form.paymentStatus === "Pending" ||
                  form.paymentStatus === "Overdue"
                ? 0
                : Math.min(sale.paidAmount, netAmount);

          return {
            ...sale,
            ...form,
            amount,
            discount,
            netAmount,
            paidAmount,
          };
        })
      );
    } else {
      const id = `SAL-${Date.now().toString().slice(-6)}`;

      setSales((previous) => [
        ...previous,
        {
          ...form,
          id,
          amount,
          discount,
          netAmount,
          paidAmount: form.paymentStatus === "Paid" ? netAmount : 0,
          createdAt: new Date().toLocaleDateString("en-IN"),
        },
      ]);
    }

    closeModal();
  };

  const deleteSale = (id) => {
    if (!window.confirm("Are you sure you want to delete this sale record?")) {
      return;
    }

    setSales((previous) => previous.filter((sale) => sale.id !== id));
    setSelectedSale(null);
  };

  const getPaymentClass = (status) => {
    if (status === "Paid") return "sales-payment-paid";
    if (status === "Partial") return "sales-payment-partial";
    if (status === "Overdue") return "sales-payment-overdue";
    return "sales-payment-pending";
  };

  const getSaleClass = (status) => {
    if (status === "Confirmed") return "sales-status-confirmed";
    if (status === "Cancelled") return "sales-status-cancelled";
    return "sales-status-draft";
  };

  return (
    <div className="sales-page">
      <div className="sales-heading">
        <div>
          <span className="sales-eyebrow">BUSINESS MANAGEMENT</span>
          <h1>Sales</h1>
          <p>Track product sales, client deals and payment collections.</p>
        </div>

        <button className="sales-primary-btn" onClick={openAddModal}>
          <Plus size={18} />
          Record Sale
        </button>
      </div>

      <div className="sales-stats">
        <div className="sales-stat-card">
          <div className="sales-stat-icon sales-icon-total">
            <TrendingUp size={21} />
          </div>
          <div>
            <span>Confirmed Sales Value</span>
            <h2>{formatCurrency(stats.totalSales)}</h2>
          </div>
        </div>

        <div className="sales-stat-card">
          <div className="sales-stat-icon sales-icon-collected">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Amount Collected</span>
            <h2>{formatCurrency(stats.collected)}</h2>
          </div>
        </div>

        <div className="sales-stat-card">
          <div className="sales-stat-icon sales-icon-pending">
            <Clock size={21} />
          </div>
          <div>
            <span>Pending Amount</span>
            <h2>{formatCurrency(stats.pending)}</h2>
          </div>
        </div>

        <div className="sales-stat-card">
          <div className="sales-stat-icon sales-icon-count">
            <FileText size={21} />
          </div>
          <div>
            <span>Total Sale Records</span>
            <h2>{stats.count}</h2>
          </div>
        </div>
      </div>

      <div className="sales-content-card">
        <div className="sales-toolbar">
          <div className="sales-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search sale ID, client or product..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="sales-filters">
            <select
              value={paymentFilter}
              onChange={(event) => setPaymentFilter(event.target.value)}
            >
              <option value="All">All Payments</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Pending">Pending</option>
              <option value="Overdue">Overdue</option>
            </select>

            <select
              value={saleFilter}
              onChange={(event) => setSaleFilter(event.target.value)}
            >
              <option value="All">All Sales</option>
              <option value="Draft">Draft</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="sales-table-wrap">
          <table className="sales-table">
            <thead>
              <tr>
                <th>SALE ID</th>
                <th>CLIENT</th>
                <th>PRODUCT</th>
                <th>SALE DATE</th>
                <th>NET AMOUNT</th>
                <th>PAYMENT</th>
                <th>SALE STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredSales.length > 0 ? (
                filteredSales.map((sale) => (
                  <tr key={sale.id}>
                    <td><strong className="sales-id">{sale.id}</strong></td>
                    <td>
                      <div className="sales-client-cell">
                        <div className="sales-client-avatar">
                          {sale.client.charAt(0).toUpperCase()}
                        </div>
                        <strong>{sale.client}</strong>
                      </div>
                    </td>
                    <td>{sale.product}</td>
                    <td>{new Date(`${sale.saleDate}T00:00:00`).toLocaleDateString("en-IN")}</td>
                    <td><strong>{formatCurrency(sale.netAmount)}</strong></td>
                    <td>
                      <span className={`sales-status ${getPaymentClass(sale.paymentStatus)}`}>
                        {sale.paymentStatus}
                      </span>
                    </td>
                    <td>
                      <span className={`sales-status ${getSaleClass(sale.saleStatus)}`}>
                        {sale.saleStatus}
                      </span>
                    </td>
                    <td>
                      <div className="sales-actions">
                        <button title="View" onClick={() => setSelectedSale(sale)}>
                          <Eye size={16} />
                        </button>
                        <button title="Edit" onClick={() => openEditModal(sale)}>
                          <Pencil size={16} />
                        </button>
                        <button
                          title="Delete"
                          className="sales-delete-action"
                          onClick={() => deleteSale(sale.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8">
                    <div className="sales-empty">
                      <div className="sales-empty-icon">
                        <IndianRupee size={27} />
                      </div>
                      <h3>
                        {search || paymentFilter !== "All" || saleFilter !== "All"
                          ? "No matching sales"
                          : "No sales recorded yet"}
                      </h3>
                      <p>
                        {search || paymentFilter !== "All" || saleFilter !== "All"
                          ? "Try changing your search or filters."
                          : "Record your first product sale to get started."}
                      </p>
                      {!search && paymentFilter === "All" && saleFilter === "All" && (
                        <button className="sales-primary-btn" onClick={openAddModal}>
                          <Plus size={17} />
                          Record First Sale
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="sales-footer">
          Showing {filteredSales.length} of {sales.length} sales
        </div>
      </div>

      {showModal && (
        <div className="sales-modal-backdrop" onMouseDown={closeModal}>
          <div
            className="sales-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="sales-modal-header">
              <div>
                <span>SALES MANAGEMENT</span>
                <h2>{editingId ? "Edit Sale" : "Record New Sale"}</h2>
                <p>Enter the client purchase and payment details.</p>
              </div>
              <button className="sales-close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="sales-form-grid">
                <div className="sales-field">
                  <label>Client Company <b>*</b></label>
                  <input
                    name="client"
                    value={form.client}
                    onChange={handleChange}
                    placeholder="Enter client company"
                  />
                </div>

                <div className="sales-field">
                  <label>Product <b>*</b></label>
                  <input
                    name="product"
                    value={form.product}
                    onChange={handleChange}
                    placeholder="Enter product name"
                  />
                </div>

                <div className="sales-field">
                  <label>Sale Date <b>*</b></label>
                  <input
                    type="date"
                    name="saleDate"
                    value={form.saleDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="sales-field">
                  <label>Sale Amount (₹) <b>*</b></label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="amount"
                    value={form.amount}
                    onChange={handleChange}
                    placeholder="Enter sale amount"
                  />
                </div>

                <div className="sales-field">
                  <label>Discount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="discount"
                    value={form.discount}
                    onChange={handleChange}
                    placeholder="0"
                  />
                </div>

                <div className="sales-field">
                  <label>Payment Status</label>
                  <select
                    name="paymentStatus"
                    value={form.paymentStatus}
                    onChange={handleChange}
                  >
                    <option>Pending</option>
                    <option>Partial</option>
                    <option>Paid</option>
                    <option>Overdue</option>
                  </select>
                </div>

                <div className="sales-field">
                  <label>Sale Status</label>
                  <select
                    name="saleStatus"
                    value={form.saleStatus}
                    onChange={handleChange}
                  >
                    <option>Draft</option>
                    <option>Confirmed</option>
                    <option>Cancelled</option>
                  </select>
                </div>

                <div className="sales-field">
                  <label>Payment Method</label>
                  <select
                    name="paymentMethod"
                    value={form.paymentMethod}
                    onChange={handleChange}
                  >
                    <option>Bank Transfer</option>
                    <option>UPI</option>
                    <option>Cash</option>
                    <option>Card</option>
                    <option>Cheque</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="sales-field sales-field-full">
                  <label>Notes</label>
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Add any additional sale notes..."
                  />
                </div>
              </div>

              {form.amount !== "" && Number(form.amount) >= 0 && (
                <div className="sales-net-preview">
                  <span>Net Amount</span>
                  <strong>
                    {formatCurrency(
                      Math.max(0, Number(form.amount) - Number(form.discount || 0))
                    )}
                  </strong>
                </div>
              )}

              {error && <div className="sales-form-error">{error}</div>}

              <div className="sales-modal-footer">
                <button
                  type="button"
                  className="sales-secondary-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="sales-primary-btn">
                  {editingId ? "Save Changes" : "Record Sale"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedSale && (
        <div
          className="sales-modal-backdrop"
          onMouseDown={() => setSelectedSale(null)}
        >
          <div
            className="sales-detail-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="sales-modal-header">
              <div>
                <span>SALE DETAILS</span>
                <h2>{selectedSale.id}</h2>
                <p>{selectedSale.client}</p>
              </div>
              <button
                className="sales-close-btn"
                onClick={() => setSelectedSale(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="sales-detail-badges">
              <span className={`sales-status ${getPaymentClass(selectedSale.paymentStatus)}`}>
                {selectedSale.paymentStatus}
              </span>
              <span className={`sales-status ${getSaleClass(selectedSale.saleStatus)}`}>
                {selectedSale.saleStatus}
              </span>
            </div>

            <div className="sales-detail-list">
              <div>
                <Building2 size={18} />
                <section><small>Client</small><strong>{selectedSale.client}</strong></section>
              </div>
              <div>
                <Package size={18} />
                <section><small>Product</small><strong>{selectedSale.product}</strong></section>
              </div>
              <div>
                <CalendarDays size={18} />
                <section><small>Sale Date</small><strong>{new Date(`${selectedSale.saleDate}T00:00:00`).toLocaleDateString("en-IN")}</strong></section>
              </div>
              <div>
                <IndianRupee size={18} />
                <section><small>Sale Amount</small><strong>{formatCurrency(selectedSale.amount)}</strong></section>
              </div>
              <div>
                <IndianRupee size={18} />
                <section><small>Discount</small><strong>{formatCurrency(selectedSale.discount)}</strong></section>
              </div>
              <div>
                <TrendingUp size={18} />
                <section><small>Net Amount</small><strong>{formatCurrency(selectedSale.netAmount)}</strong></section>
              </div>
              <div>
                <CreditCard size={18} />
                <section><small>Payment Method</small><strong>{selectedSale.paymentMethod}</strong></section>
              </div>
              <div>
                <FileText size={18} />
                <section><small>Notes</small><strong>{selectedSale.notes || "Not provided"}</strong></section>
              </div>
            </div>

            <div className="sales-detail-actions">
              <button
                className="sales-secondary-btn"
                onClick={() => openEditModal(selectedSale)}
              >
                <Pencil size={16} />
                Edit Sale
              </button>
              <button
                className="sales-primary-btn"
                onClick={() => {
                  setSales((previous) =>
                    previous.map((sale) =>
                      sale.id === selectedSale.id
                        ? {
                            ...sale,
                            saleStatus: "Confirmed",
                            paymentStatus: "Paid",
                            paidAmount: sale.netAmount,
                          }
                        : sale
                    )
                  );
                  setSelectedSale(null);
                }}
                disabled={
                  selectedSale.saleStatus === "Cancelled" ||
                  selectedSale.paymentStatus === "Paid"
                }
              >
                <CheckCircle2 size={16} />
                Mark as Paid
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Sales;
