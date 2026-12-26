import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  KeyRound,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  Monitor,
  RefreshCw,
  Ban,
  Copy,
} from "lucide-react";
import "./LicenseManagement.css";

const emptyForm = {
  licenseKey: "",
  client: "",
  product: "",
  plan: "",
  licenseType: "Subscription",
  startDate: "",
  expiryDate: "",
  activationLimit: "1",
  activatedDevices: "0",
  status: "Active",
  notes: "",
};

const statusOptions = [
  "Active",
  "Expired",
  "Suspended",
  "Revoked",
];

const defaultProductOptions = [
  "SEYAL Payment Verification",
  "Business Management",
];

const defaultPlanOptions = [
  "Basic",
  "Professional",
  "Enterprise",
];

function normalizeKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function dedupeOptionList(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter((item) => {
    const clean = String(item || "").trim();
    if (!clean) return false;
    const key = normalizeKey(clean);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function dedupeLicenses(list) {
  if (!Array.isArray(list)) return [];
  const seenIds = new Set();
  const seenKeys = new Set();

  return list.filter((license) => {
    if (!license) return false;
    const id = String(license.id ?? "").trim();
    const key = normalizeKey(license.licenseKey);

    if (id && seenIds.has(id)) return false;
    if (key && seenKeys.has(key)) return false;

    if (id) seenIds.add(id);
    if (key) seenKeys.add(key);
    return true;
  });
}

function formatDate(value) {
  if (!value) return "No expiry";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function generateLicenseKey() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const block = () =>
    Array.from(
      { length: 4 },
      () => chars[Math.floor(Math.random() * chars.length)]
    ).join("");

  return `MK-${block()}-${block()}-${block()}-${block()}`;
}

function getEffectiveStatus(license) {
  if (license.status !== "Active") return license.status;

  if (license.expiryDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(`${license.expiryDate}T00:00:00`);

    if (expiry < today) return "Expired";
  }

  return "Active";
}

function addOneYearToExpiry(expiryDateStr) {
  const baseDate = expiryDateStr
    ? new Date(`${expiryDateStr}T00:00:00`)
    : new Date();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (baseDate < today) {
    baseDate.setTime(today.getTime());
  }

  const nextExpiry = new Date(baseDate);
  nextExpiry.setFullYear(nextExpiry.getFullYear() + 1);

  return [
    nextExpiry.getFullYear(),
    String(nextExpiry.getMonth() + 1).padStart(2, "0"),
    String(nextExpiry.getDate()).padStart(2, "0"),
  ].join("-");
}

function LicenseManagement({
  initialLicenses = [],
  products = defaultProductOptions,
  plans = defaultPlanOptions,
}) {
  const [licenses, setLicenses] = useState(() =>
    dedupeLicenses(initialLicenses)
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [productFilter, setProductFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [viewLicense, setViewLicense] = useState(null);

  const cleanLicenses = useMemo(() => dedupeLicenses(licenses), [licenses]);

  const productOptions = useMemo(() => {
    const fromLicenses = cleanLicenses.map((l) => l.product);
    return dedupeOptionList([...products, ...fromLicenses]);
  }, [products, cleanLicenses]);

  const planOptions = useMemo(() => {
    const fromLicenses = cleanLicenses.map((l) => l.plan);
    return dedupeOptionList([...plans, ...fromLicenses]);
  }, [plans, cleanLicenses]);

  const stats = useMemo(() => {
    const effective = cleanLicenses.map((license) => ({
      ...license,
      effectiveStatus: getEffectiveStatus(license),
    }));

    return {
      total: cleanLicenses.length,
      active: effective.filter((item) => item.effectiveStatus === "Active")
        .length,
      expired: effective.filter((item) => item.effectiveStatus === "Expired")
        .length,
      suspended: effective.filter(
        (item) => item.effectiveStatus === "Suspended"
      ).length,
      revoked: effective.filter((item) => item.effectiveStatus === "Revoked")
        .length,
    };
  }, [cleanLicenses]);

  const filteredLicenses = useMemo(() => {
    const text = normalizeKey(search);

    return cleanLicenses.filter((license) => {
      const matchesSearch =
        !text ||
        [license.licenseKey, license.client, license.product, license.plan].some(
          (value) => normalizeKey(value).includes(text)
        );

      const matchesStatus =
        statusFilter === "All" ||
        getEffectiveStatus(license) === statusFilter;

      const matchesProduct =
        productFilter === "All" ||
        normalizeKey(license.product) === normalizeKey(productFilter);

      return matchesSearch && matchesStatus && matchesProduct;
    });
  }, [cleanLicenses, search, statusFilter, productFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      licenseKey: generateLicenseKey(),
    });
    setError("");
    setShowModal(true);
  };

  const openEditModal = (license) => {
    setViewLicense(null);
    setEditingId(license.id);
    setForm({
      licenseKey: license.licenseKey,
      client: license.client,
      product: license.product,
      plan: license.plan,
      licenseType: license.licenseType,
      startDate: license.startDate,
      expiryDate: license.expiryDate || "",
      activationLimit: String(license.activationLimit),
      activatedDevices: String(license.activatedDevices),
      status: license.status,
      notes: license.notes || "",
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

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const saveLicense = (event) => {
    event.preventDefault();

    if (
      !form.licenseKey.trim() ||
      !form.client.trim() ||
      !form.product ||
      !form.plan ||
      !form.startDate ||
      !form.activationLimit
    ) {
      setError("Please fill all required fields.");
      return;
    }

    if (form.licenseType === "Subscription" && !form.expiryDate) {
      setError("Please enter an expiry date for subscription licenses.");
      return;
    }

    if (form.expiryDate && form.expiryDate < form.startDate) {
      setError("Expiry date cannot be earlier than the start date.");
      return;
    }

    const activationLimit = Number(form.activationLimit);
    const activatedDevices = Number(form.activatedDevices);

    if (!Number.isInteger(activationLimit) || activationLimit < 1) {
      setError("Activation limit must be at least 1.");
      return;
    }

    if (!Number.isInteger(activatedDevices) || activatedDevices < 0) {
      setError("Activated devices must be zero or more.");
      return;
    }

    if (activatedDevices > activationLimit) {
      setError("Activated devices cannot exceed the activation limit.");
      return;
    }

    const duplicate = cleanLicenses.some(
      (license) =>
        normalizeKey(license.licenseKey) === normalizeKey(form.licenseKey) &&
        license.id !== editingId
    );

    if (duplicate) {
      setError("This license key already exists.");
      return;
    }

    const licenseData = {
      ...form,
      licenseKey: form.licenseKey.trim(),
      client: form.client.trim(),
      activationLimit,
      activatedDevices,
      expiryDate: form.licenseType === "Perpetual" ? "" : form.expiryDate,
      notes: form.notes.trim(),
    };

    setLicenses((previous) => {
      const next = editingId
        ? previous.map((license) =>
            license.id === editingId ? { ...license, ...licenseData } : license
          )
        : [{ ...licenseData, id: Date.now() }, ...previous];
      return dedupeLicenses(next);
    });

    closeModal();
  };

  const deleteLicense = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this license?"
    );

    if (!confirmed) return;

    setLicenses((previous) =>
      dedupeLicenses(previous.filter((license) => license.id !== id))
    );

    if (viewLicense?.id === id) setViewLicense(null);
  };

  const updateStatus = (id, status) => {
    setLicenses((previous) =>
      dedupeLicenses(
        previous.map((license) =>
          license.id === id ? { ...license, status } : license
        )
      )
    );

    setViewLicense((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );
  };

  const renewLicense = (id) => {
    setLicenses((previous) =>
      dedupeLicenses(
        previous.map((license) => {
          if (license.id !== id) return license;
          return {
            ...license,
            expiryDate: addOneYearToExpiry(license.expiryDate),
            status: "Active",
          };
        })
      )
    );

    setViewLicense((previous) => {
      if (!previous || previous.id !== id) return previous;
      return {
        ...previous,
        expiryDate: addOneYearToExpiry(previous.expiryDate),
        status: "Active",
      };
    });
  };

  const changeDeviceCount = (id, direction) => {
    setLicenses((previous) =>
      dedupeLicenses(
        previous.map((license) => {
          if (license.id !== id) return license;

          const current = Number(license.activatedDevices);
          const limit = Number(license.activationLimit);

          const next =
            direction === "add"
              ? Math.min(current + 1, limit)
              : Math.max(current - 1, 0);

          return { ...license, activatedDevices: next };
        })
      )
    );

    setViewLicense((previous) => {
      if (!previous || previous.id !== id) return previous;

      const current = Number(previous.activatedDevices);
      const limit = Number(previous.activationLimit);

      const next =
        direction === "add"
          ? Math.min(current + 1, limit)
          : Math.max(current - 1, 0);

      return { ...previous, activatedDevices: next };
    });
  };

  const copyLicenseKey = (key) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(key).catch(() => {
        window.prompt("Copy license key:", key);
      });
    } else {
      window.prompt("Copy license key:", key);
    }
  };

  return (
    <div className="license-page">
      <div className="license-heading">
        <div>
          <span className="license-eyebrow">PLATFORM MANAGEMENT</span>
          <h1>License Management</h1>
          <p>Issue, monitor and manage software licenses for client companies.</p>
        </div>

        <button
          type="button"
          className="license-primary-btn"
          onClick={openAddModal}
        >
          <Plus size={18} />
          Generate License
        </button>
      </div>

      <div className="license-stats">
        <div className="license-stat-card">
          <div className="license-stat-icon neutral">
            <KeyRound size={20} />
          </div>
          <div>
            <span>Total Licenses</span>
            <h2>{stats.total}</h2>
          </div>
        </div>
        <div className="license-stat-card">
          <div className="license-stat-icon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>Active Licenses</span>
            <h2>{stats.active}</h2>
          </div>
        </div>
        <div className="license-stat-card">
          <div className="license-stat-icon red">
            <AlertTriangle size={20} />
          </div>
          <div>
            <span>Expired Licenses</span>
            <h2>{stats.expired}</h2>
          </div>
        </div>
        <div className="license-stat-card">
          <div className="license-stat-icon gold">
            <Clock3 size={20} />
          </div>
          <div>
            <span>Suspended</span>
            <h2>{stats.suspended}</h2>
          </div>
        </div>
        <div className="license-stat-card">
          <div className="license-stat-icon dark">
            <Ban size={20} />
          </div>
          <div>
            <span>Revoked</span>
            <h2>{stats.revoked}</h2>
          </div>
        </div>
      </div>

      <div className="license-toolbar">
        <div className="license-search">
          <Search size={18} />
          <input
            placeholder="Search license key, client or product..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          {statusOptions.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>

        <select
          value={productFilter}
          onChange={(event) => setProductFilter(event.target.value)}
        >
          <option value="All">All Products</option>
          {productOptions.map((product) => (
            <option key={product}>{product}</option>
          ))}
        </select>
      </div>

      <div className="license-table-card">
        <div className="license-section-heading">
          <div>
            <h3>License Records</h3>
            <p>{filteredLicenses.length} licenses found</p>
          </div>
        </div>

        <div className="license-table-wrap">
          <table className="license-table">
            <thead>
              <tr>
                <th>LICENSE KEY</th>
                <th>CLIENT / PRODUCT</th>
                <th>PLAN</th>
                <th>VALIDITY</th>
                <th>DEVICES</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredLicenses.length ? (
                filteredLicenses.map((license) => {
                  const effectiveStatus = getEffectiveStatus(license);
                  const limit = Number(license.activationLimit);
                  const used = Number(license.activatedDevices);

                  return (
                    <tr key={license.id}>
                      <td>
                        <div className="license-key-cell">
                          <strong>{license.licenseKey}</strong>
                          <button
                            type="button"
                            title="Copy license key"
                            onClick={() => copyLicenseKey(license.licenseKey)}
                          >
                            <Copy size={14} />
                          </button>
                        </div>
                      </td>
                      <td>
                        <strong>{license.client}</strong>
                        <span>{license.product}</span>
                      </td>
                      <td>{license.plan}</td>
                      <td>
                        <strong>{formatDate(license.startDate)}</strong>
                        <span>to {formatDate(license.expiryDate)}</span>
                      </td>
                      <td>
                        <strong>
                          {used} / {limit}
                        </strong>
                        <div className="license-device-track">
                          <div
                            style={{
                              width: `${Math.min((used / limit) * 100, 100)}%`,
                            }}
                          />
                        </div>
                      </td>
                      <td>
                        <span
                          className={`license-status ${normalizeKey(
                            effectiveStatus
                          )}`}
                        >
                          {effectiveStatus}
                        </span>
                      </td>
                      <td>
                        <div className="license-actions">
                          <button
                            type="button"
                            title="View"
                            onClick={() => setViewLicense(license)}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => openEditModal(license)}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            className="license-delete-action"
                            title="Delete"
                            onClick={() => deleteLicense(license.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="license-empty">
                    <KeyRound size={30} />
                    <strong>No licenses found</strong>
                    <span>Try another search or generate a new license.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="license-modal-overlay" onMouseDown={closeModal}>
          <div
            className="license-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="license-modal-header">
              <div>
                <h2>{editingId ? "Edit License" : "Generate New License"}</h2>
                <p>Configure the product license and activation limits.</p>
              </div>
              <button type="button" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveLicense}>
              <div className="license-form-grid">
                <label className="license-full-width">
                  License Key <span>*</span>
                  <div className="license-key-input">
                    <input
                      name="licenseKey"
                      value={form.licenseKey}
                      onChange={handleChange}
                      required
                    />
                    <button
                      type="button"
                      title="Generate another key"
                      onClick={() =>
                        setForm((previous) => ({
                          ...previous,
                          licenseKey: generateLicenseKey(),
                        }))
                      }
                    >
                      <RefreshCw size={16} />
                    </button>
                  </div>
                </label>

                <label>
                  Client / Company <span>*</span>
                  <input
                    name="client"
                    value={form.client}
                    onChange={handleChange}
                    placeholder="Enter client name"
                    required
                  />
                </label>

                <label>
                  Product <span>*</span>
                  <select
                    name="product"
                    value={form.product}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select product</option>
                    {productOptions.map((product) => (
                      <option key={product}>{product}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Plan <span>*</span>
                  <select
                    name="plan"
                    value={form.plan}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select plan</option>
                    {planOptions.map((plan) => (
                      <option key={plan}>{plan}</option>
                    ))}
                  </select>
                </label>

                <label>
                  License Type
                  <select
                    name="licenseType"
                    value={form.licenseType}
                    onChange={handleChange}
                  >
                    <option>Subscription</option>
                    <option>Perpetual</option>
                    <option>Trial</option>
                  </select>
                </label>

                <label>
                  Start Date <span>*</span>
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    required
                  />
                </label>

                {form.licenseType !== "Perpetual" && (
                  <label>
                    Expiry Date{" "}
                    {form.licenseType === "Subscription" && <span>*</span>}
                    <input
                      type="date"
                      name="expiryDate"
                      value={form.expiryDate}
                      onChange={handleChange}
                      required={form.licenseType === "Subscription"}
                    />
                  </label>
                )}

                <label>
                  Activation Limit <span>*</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    name="activationLimit"
                    value={form.activationLimit}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Activated Devices
                  <input
                    type="number"
                    min="0"
                    step="1"
                    name="activatedDevices"
                    value={form.activatedDevices}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  License Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {statusOptions.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>

                <label className="license-full-width">
                  Notes
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Additional license details..."
                  />
                </label>
              </div>

              {error && <div className="license-form-error">{error}</div>}

              <div className="license-modal-footer">
                <button
                  type="button"
                  className="license-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="license-primary-btn">
                  {editingId ? "Save Changes" : "Generate License"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewLicense && (
        <div
          className="license-modal-overlay"
          onMouseDown={() => setViewLicense(null)}
        >
          <div
            className="license-modal license-detail-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="license-modal-header">
              <div>
                <span className="license-eyebrow">LICENSE DETAILS</span>
                <h2>{viewLicense.client}</h2>
                <p>{viewLicense.product}</p>
              </div>
              <button type="button" onClick={() => setViewLicense(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="license-detail-content">
              <div className="license-detail-key">
                <span>License Key</span>
                <div>
                  <strong>{viewLicense.licenseKey}</strong>
                  <button
                    type="button"
                    onClick={() => copyLicenseKey(viewLicense.licenseKey)}
                    title="Copy key"
                  >
                    <Copy size={15} />
                  </button>
                </div>
              </div>

              <div className="license-detail-grid">
                <div>
                  <span>Plan</span>
                  <strong>{viewLicense.plan}</strong>
                </div>
                <div>
                  <span>License Type</span>
                  <strong>{viewLicense.licenseType}</strong>
                </div>
                <div>
                  <span>Start Date</span>
                  <strong>{formatDate(viewLicense.startDate)}</strong>
                </div>
                <div>
                  <span>Expiry Date</span>
                  <strong>{formatDate(viewLicense.expiryDate)}</strong>
                </div>
                <div>
                  <span>Activation Limit</span>
                  <strong>{viewLicense.activationLimit}</strong>
                </div>
                <div>
                  <span>Activated Devices</span>
                  <strong>{viewLicense.activatedDevices}</strong>
                </div>
                <div>
                  <span>Effective Status</span>
                  <strong>{getEffectiveStatus(viewLicense)}</strong>
                </div>
                <div>
                  <span>Available Activations</span>
                  <strong>
                    {Math.max(
                      0,
                      Number(viewLicense.activationLimit) -
                        Number(viewLicense.activatedDevices)
                    )}
                  </strong>
                </div>
                <div className="license-detail-notes">
                  <span>Notes</span>
                  <strong>{viewLicense.notes || "No additional notes."}</strong>
                </div>
              </div>

              <div className="license-device-management">
                <div>
                  <Monitor size={18} />
                  <strong>Device Activations</strong>
                </div>
                <div className="license-device-controls">
                  <button
                    type="button"
                    disabled={Number(viewLicense.activatedDevices) <= 0}
                    onClick={() =>
                      changeDeviceCount(viewLicense.id, "remove")
                    }
                  >
                    −
                  </button>
                  <strong>
                    {viewLicense.activatedDevices} /{" "}
                    {viewLicense.activationLimit}
                  </strong>
                  <button
                    type="button"
                    disabled={
                      Number(viewLicense.activatedDevices) >=
                      Number(viewLicense.activationLimit)
                    }
                    onClick={() => changeDeviceCount(viewLicense.id, "add")}
                  >
                    +
                  </button>
                </div>
                <small>
                  Demo device counter only. Actual device registration must be
                  validated by the backend.
                </small>
              </div>
            </div>

            <div className="license-detail-actions">
              {viewLicense.status !== "Revoked" && (
                <>
                  <button
                    type="button"
                    className="license-cancel-btn"
                    onClick={() =>
                      updateStatus(
                        viewLicense.id,
                        viewLicense.status === "Suspended"
                          ? "Active"
                          : "Suspended"
                      )
                    }
                  >
                    <Ban size={15} />
                    {viewLicense.status === "Suspended"
                      ? "Reactivate"
                      : "Suspend"}
                  </button>
                  <button
                    type="button"
                    className="license-cancel-btn"
                    onClick={() => renewLicense(viewLicense.id)}
                  >
                    <RefreshCw size={15} /> Renew 1 Year
                  </button>
                  <button
                    type="button"
                    className="license-revoke-btn"
                    onClick={() => updateStatus(viewLicense.id, "Revoked")}
                  >
                    Revoke License
                  </button>
                </>
              )}
              <button
                type="button"
                className="license-primary-btn"
                onClick={() => openEditModal(viewLicense)}
              >
                <Pencil size={15} /> Edit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LicenseManagement;
