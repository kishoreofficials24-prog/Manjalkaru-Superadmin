
import React, { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Package,
  CheckCircle2,
  Code2,
  PauseCircle,
  Eye,
  Pencil,
  Trash2,
  X,
  Layers,
  CalendarDays,
  IndianRupee,
  Tag,
  FileText,
} from "lucide-react";
import "./Products.css";

const emptyForm = {
  name: "",
  code: "",
  category: "Web Application",
  version: "1.0.0",
  billingType: "One Time",
  price: "",
  status: "In Development",
  description: "",
  features: "",
};

function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const stats = useMemo(() => ({
    total: products.length,
    active: products.filter((p) => p.status === "Active").length,
    development: products.filter((p) => p.status === "In Development").length,
    inactive: products.filter((p) => p.status === "Inactive").length,
  }), [products]);

  const filteredProducts = useMemo(() => {
    const term = search.toLowerCase().trim();

    return products.filter((product) => {
      const matchesSearch = [
        product.name,
        product.code,
        product.category,
        product.description,
      ].some((value) => value.toLowerCase().includes(term));

      const matchesStatus =
        statusFilter === "All" || product.status === statusFilter;

      const matchesCategory =
        categoryFilter === "All" || product.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [products, search, statusFilter, categoryFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setForm({ ...product });
    setError("");
    setSelectedProduct(null);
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
      !form.name.trim() ||
      !form.code.trim() ||
      !form.category ||
      !form.version.trim() ||
      form.price === ""
    ) {
      setError("Please fill all required fields.");
      return;
    }

    const duplicate = products.some(
      (product) =>
        product.code.toLowerCase() === form.code.trim().toLowerCase() &&
        product.id !== editingId
    );

    if (duplicate) {
      setError("This product code already exists.");
      return;
    }

    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) {
      setError("Please enter a valid product price.");
      return;
    }

    if (editingId) {
      setProducts((previous) =>
        previous.map((product) =>
          product.id === editingId
            ? { ...form, id: editingId, price }
            : product
        )
      );
    } else {
      setProducts((previous) => [
        ...previous,
        {
          ...form,
          id: `PRD-${Date.now().toString().slice(-6)}`,
          price,
          createdAt: new Date().toLocaleDateString("en-IN"),
        },
      ]);
    }

    closeModal();
  };

  const deleteProduct = (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    setProducts((previous) =>
      previous.filter((product) => product.id !== id)
    );
    setSelectedProduct(null);
  };

  const getStatusClass = (status) => {
    if (status === "Active") return "products-status-active";
    if (status === "Inactive") return "products-status-inactive";
    return "products-status-development";
  };

  const formatPrice = (price) =>
    Number(price).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });

  return (
    <div className="products-page">
      <div className="products-heading">
        <div>
          <span className="products-eyebrow">BUSINESS MANAGEMENT</span>
          <h1>Products</h1>
          <p>Manage software products developed and offered by ManjalKaru.</p>
        </div>

        <button className="products-primary-btn" onClick={openAddModal}>
          <Plus size={18} />
          Add Product
        </button>
      </div>

      <div className="products-stats">
        <div className="products-stat-card">
          <div className="products-stat-icon products-icon-total">
            <Package size={21} />
          </div>
          <div>
            <span>Total Products</span>
            <h2>{stats.total}</h2>
          </div>
        </div>

        <div className="products-stat-card">
          <div className="products-stat-icon products-icon-active">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Active Products</span>
            <h2>{stats.active}</h2>
          </div>
        </div>

        <div className="products-stat-card">
          <div className="products-stat-icon products-icon-development">
            <Code2 size={21} />
          </div>
          <div>
            <span>In Development</span>
            <h2>{stats.development}</h2>
          </div>
        </div>

        <div className="products-stat-card">
          <div className="products-stat-icon products-icon-inactive">
            <PauseCircle size={21} />
          </div>
          <div>
            <span>Inactive</span>
            <h2>{stats.inactive}</h2>
          </div>
        </div>
      </div>

      <div className="products-content-card">
        <div className="products-toolbar">
          <div className="products-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search product name, code or category..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="products-filters">
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="Web Application">Web Application</option>
              <option value="Mobile Application">Mobile Application</option>
              <option value="Website">Website</option>
              <option value="Desktop Application">Desktop Application</option>
              <option value="AI Solution">AI Solution</option>
              <option value="Other">Other</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="In Development">In Development</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="products-grid">
          {filteredProducts.length > 0 ? (
            filteredProducts.map((product) => (
              <div className="products-card" key={product.id}>
                <div className="products-card-top">
                  <div className="products-card-icon">
                    <Package size={23} />
                  </div>
                  <span className={`products-status ${getStatusClass(product.status)}`}>
                    {product.status}
                  </span>
                </div>

                <div className="products-card-title">
                  <h3>{product.name}</h3>
                  <span>{product.code}</span>
                </div>

                <p className="products-card-description">
                  {product.description || "No product description added yet."}
                </p>

                <div className="products-card-meta">
                  <span><Layers size={14} /> {product.category}</span>
                  <span><Tag size={14} /> Version {product.version}</span>
                </div>

                <div className="products-card-bottom">
                  <div>
                    <small>{product.billingType}</small>
                    <strong>₹{formatPrice(product.price)}</strong>
                  </div>

                  <div className="products-card-actions">
                    <button
                      title="View product"
                      onClick={() => setSelectedProduct(product)}
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      title="Edit product"
                      onClick={() => openEditModal(product)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      title="Delete product"
                      className="products-delete-action"
                      onClick={() => deleteProduct(product.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="products-empty">
              <div className="products-empty-icon">
                <Package size={28} />
              </div>
              <h3>
                {search || statusFilter !== "All" || categoryFilter !== "All"
                  ? "No matching products"
                  : "No products added yet"}
              </h3>
              <p>
                {search || statusFilter !== "All" || categoryFilter !== "All"
                  ? "Try changing your search or filters."
                  : "Add your first ManjalKaru product to get started."}
              </p>
              {!search && statusFilter === "All" && categoryFilter === "All" && (
                <button className="products-primary-btn" onClick={openAddModal}>
                  <Plus size={17} />
                  Add First Product
                </button>
              )}
            </div>
          )}
        </div>

        <div className="products-footer">
          Showing {filteredProducts.length} of {products.length} products
        </div>
      </div>

      {showModal && (
        <div className="products-modal-backdrop" onMouseDown={closeModal}>
          <div
            className="products-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="products-modal-header">
              <div>
                <span>PRODUCT MANAGEMENT</span>
                <h2>{editingId ? "Edit Product" : "Add New Product"}</h2>
                <p>Enter the software product details.</p>
              </div>
              <button className="products-close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="products-form-grid">
                <div className="products-field">
                  <label>Product Name <b>*</b></label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g. Attendance Management"
                  />
                </div>

                <div className="products-field">
                  <label>Product Code <b>*</b></label>
                  <input
                    name="code"
                    value={form.code}
                    onChange={handleChange}
                    placeholder="e.g. MK-ATT-001"
                  />
                </div>

                <div className="products-field">
                  <label>Category <b>*</b></label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                  >
                    <option>Web Application</option>
                    <option>Mobile Application</option>
                    <option>Website</option>
                    <option>Desktop Application</option>
                    <option>AI Solution</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="products-field">
                  <label>Version <b>*</b></label>
                  <input
                    name="version"
                    value={form.version}
                    onChange={handleChange}
                    placeholder="e.g. 1.0.0"
                  />
                </div>

                <div className="products-field">
                  <label>Billing Type</label>
                  <select
                    name="billingType"
                    value={form.billingType}
                    onChange={handleChange}
                  >
                    <option>One Time</option>
                    <option>Monthly</option>
                    <option>Yearly</option>
                    <option>Custom</option>
                  </select>
                </div>

                <div className="products-field">
                  <label>Product Price (₹) <b>*</b></label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="Enter price"
                  />
                </div>

                <div className="products-field">
                  <label>Product Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option>In Development</option>
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </div>

                <div className="products-field products-field-full">
                  <label>Product Description</label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Describe what this product does..."
                  />
                </div>

                <div className="products-field products-field-full">
                  <label>Key Features</label>
                  <textarea
                    name="features"
                    value={form.features}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Enter features separated by commas"
                  />
                </div>
              </div>

              {error && <div className="products-form-error">{error}</div>}

              <div className="products-modal-footer">
                <button
                  type="button"
                  className="products-secondary-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="products-primary-btn">
                  {editingId ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedProduct && (
        <div
          className="products-modal-backdrop"
          onMouseDown={() => setSelectedProduct(null)}
        >
          <div
            className="products-detail-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="products-modal-header">
              <div>
                <span>PRODUCT DETAILS</span>
                <h2>{selectedProduct.name}</h2>
                <p>{selectedProduct.code}</p>
              </div>
              <button
                className="products-close-btn"
                onClick={() => setSelectedProduct(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="products-detail-status">
              <span className={`products-status ${getStatusClass(selectedProduct.status)}`}>
                {selectedProduct.status}
              </span>
            </div>

            <div className="products-detail-list">
              <div>
                <Layers size={18} />
                <section><small>Category</small><strong>{selectedProduct.category}</strong></section>
              </div>
              <div>
                <Tag size={18} />
                <section><small>Version</small><strong>{selectedProduct.version}</strong></section>
              </div>
              <div>
                <IndianRupee size={18} />
                <section><small>Price</small><strong>₹{formatPrice(selectedProduct.price)}</strong></section>
              </div>
              <div>
                <CalendarDays size={18} />
                <section><small>Billing Type</small><strong>{selectedProduct.billingType}</strong></section>
              </div>
              <div>
                <FileText size={18} />
                <section>
                  <small>Description</small>
                  <strong>{selectedProduct.description || "Not provided"}</strong>
                </section>
              </div>
              <div>
                <CheckCircle2 size={18} />
                <section>
                  <small>Key Features</small>
                  <strong>{selectedProduct.features || "Not provided"}</strong>
                </section>
              </div>
            </div>

            <div className="products-detail-actions">
              <button
                className="products-secondary-btn"
                onClick={() => {
                  const nextStatus =
                    selectedProduct.status === "Active" ? "Inactive" : "Active";

                  setProducts((previous) =>
                    previous.map((product) =>
                      product.id === selectedProduct.id
                        ? { ...product, status: nextStatus }
                        : product
                    )
                  );
                  setSelectedProduct({ ...selectedProduct, status: nextStatus });
                }}
              >
                {selectedProduct.status === "Active" ? "Deactivate" : "Activate"}
              </button>
              <button
                className="products-primary-btn"
                onClick={() => openEditModal(selectedProduct)}
              >
                <Pencil size={16} />
                Edit Product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Products;
