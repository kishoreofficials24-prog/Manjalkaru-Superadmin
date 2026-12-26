
import React, { useMemo, useState } from "react";
import {
  Search,
  Plug,
  Mail,
  MessageCircle,
  CreditCard,
  Cloud,
  BarChart3,
  Globe,
  Webhook,
  KeyRound,
  Settings,
  CheckCircle2,
  AlertCircle,
  Clock,
  Plus,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  X,
  Save,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Power,
} from "lucide-react";
import "./Integrations.css";

const initialIntegrations = [
  {
    id: 1,
    name: "SMTP Email",
    category: "Email",
    provider: "Custom SMTP",
    description: "Send transactional emails, alerts and account notifications.",
    status: "Not Connected",
    fields: [
      { name: "Host", key: "host", placeholder: "smtp.example.com" },
      { name: "Port", key: "port", placeholder: "587" },
      { name: "Username", key: "username", placeholder: "user@example.com" },
      { name: "Password", key: "password", placeholder: "Enter SMTP password", secret: true },
      { name: "From Email", key: "fromEmail", placeholder: "noreply@example.com" },
    ],
  },
  {
    id: 2,
    name: "WhatsApp Business",
    category: "Messaging",
    provider: "Meta WhatsApp Cloud API",
    description: "Send WhatsApp notifications, updates and customer messages.",
    status: "Not Connected",
    fields: [
      { name: "Phone Number ID", key: "phoneNumberId", placeholder: "Enter phone number ID" },
      { name: "Business Account ID", key: "businessId", placeholder: "Enter business account ID" },
      { name: "Access Token", key: "accessToken", placeholder: "Enter access token", secret: true },
    ],
  },
  {
    id: 3,
    name: "Razorpay",
    category: "Payments",
    provider: "Razorpay",
    description: "Accept online payments and manage payment transactions.",
    status: "Not Connected",
    fields: [
      { name: "Key ID", key: "keyId", placeholder: "Enter Razorpay key ID" },
      { name: "Key Secret", key: "keySecret", placeholder: "Enter key secret", secret: true },
      { name: "Webhook Secret", key: "webhookSecret", placeholder: "Enter webhook secret", secret: true },
    ],
  },
  {
    id: 4,
    name: "Stripe",
    category: "Payments",
    provider: "Stripe",
    description: "Process international payments and subscription billing.",
    status: "Not Connected",
    fields: [
      { name: "Publishable Key", key: "publishableKey", placeholder: "Enter publishable key" },
      { name: "Secret Key", key: "secretKey", placeholder: "Enter secret key", secret: true },
      { name: "Webhook Secret", key: "webhookSecret", placeholder: "Enter webhook secret", secret: true },
    ],
  },
  {
    id: 5,
    name: "Google Drive",
    category: "Storage",
    provider: "Google",
    description: "Connect cloud storage for documents and business files.",
    status: "Not Connected",
    fields: [
      { name: "Client ID", key: "clientId", placeholder: "Enter OAuth client ID" },
      { name: "Client Secret", key: "clientSecret", placeholder: "Enter client secret", secret: true },
      { name: "Redirect URI", key: "redirectUri", placeholder: "Enter redirect URI" },
    ],
  },
  {
    id: 6,
    name: "AWS S3",
    category: "Storage",
    provider: "Amazon Web Services",
    description: "Store application files, uploads and backups in cloud storage.",
    status: "Not Connected",
    fields: [
      { name: "Access Key ID", key: "accessKeyId", placeholder: "Enter access key ID" },
      { name: "Secret Access Key", key: "secretAccessKey", placeholder: "Enter secret access key", secret: true },
      { name: "Bucket Name", key: "bucketName", placeholder: "Enter bucket name" },
      { name: "Region", key: "region", placeholder: "ap-south-1" },
    ],
  },
  {
    id: 7,
    name: "Google Analytics",
    category: "Analytics",
    provider: "Google Analytics 4",
    description: "Monitor platform traffic and usage analytics.",
    status: "Not Connected",
    fields: [
      { name: "Measurement ID", key: "measurementId", placeholder: "G-XXXXXXXXXX" },
      { name: "Property ID", key: "propertyId", placeholder: "Enter property ID" },
    ],
  },
];

const categories = [
  "All",
  "Email",
  "Messaging",
  "Payments",
  "Storage",
  "Analytics",
  "API & Webhooks",
];

const initialWebhooks = [
  {
    id: 1,
    name: "Payment Success",
    event: "payment.success",
    url: "https://example.com/webhooks/payment",
    status: "Active",
  },
  {
    id: 2,
    name: "New Client",
    event: "client.created",
    url: "https://example.com/webhooks/client",
    status: "Inactive",
  },
];

const initialApiKeys = [
  {
    id: 1,
    name: "Development API",
    prefix: "mk_dev_demo",
    created: "2026-12-01",
    status: "Active",
  },
];

function Integrations() {
  const [integrations, setIntegrations] = useState(initialIntegrations);
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedIntegration, setSelectedIntegration] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [showSecrets, setShowSecrets] = useState({});
  const [activeTab, setActiveTab] = useState("Services");
  const [webhooks, setWebhooks] = useState(initialWebhooks);
  const [apiKeys, setApiKeys] = useState(initialApiKeys);
  const [showWebhookForm, setShowWebhookForm] = useState(false);
  const [showApiKeyForm, setShowApiKeyForm] = useState(false);
  const [webhookForm, setWebhookForm] = useState({
    name: "",
    event: "payment.success",
    url: "",
  });
  const [apiKeyName, setApiKeyName] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const connectedCount = integrations.filter(
    (item) => item.status === "Connected"
  ).length;

  const filteredIntegrations = useMemo(() => {
    const query = search.toLowerCase();

    return integrations.filter((item) => {
      const matchesCategory =
        activeCategory === "All" || item.category === activeCategory;

      const matchesSearch = [
        item.name,
        item.provider,
        item.description,
        item.category,
      ].some((value) => value.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [integrations, activeCategory, search]);

  const openIntegration = (item) => {
    setSelectedIntegration(item);
    setFormValues({});
    setShowSecrets({});
    setNotice("");
    setError("");
  };

  const updateFormValue = (key, value) => {
    setFormValues((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const saveIntegration = (event) => {
    event.preventDefault();

    const missing = selectedIntegration.fields.find(
      (field) => !String(formValues[field.key] || "").trim()
    );

    if (missing) {
      setError(`${missing.name} is required.`);
      return;
    }

    setIntegrations((previous) =>
      previous.map((item) =>
        item.id === selectedIntegration.id
          ? { ...item, status: "Connected" }
          : item
      )
    );

    setSelectedIntegration(null);
    setNotice(`${selectedIntegration.name} configuration saved in this session. Demo status marked Connected.`);
    setError("");
  };

  const disconnectIntegration = (item) => {
    const confirmed = window.confirm(
      `Disconnect ${item.name} in this demo interface?`
    );

    if (!confirmed) return;

    setIntegrations((previous) =>
      previous.map((integration) =>
        integration.id === item.id
          ? { ...integration, status: "Not Connected" }
          : integration
      )
    );

    setNotice(`${item.name} marked as Not Connected in this session.`);
  };

  const addWebhook = (event) => {
    event.preventDefault();

    if (!webhookForm.name.trim() || !webhookForm.url.trim()) {
      setError("Enter a webhook name and URL.");
      return;
    }

    try {
      const parsed = new URL(webhookForm.url);

      if (parsed.protocol !== "https:") {
        setError("Webhook URL must use HTTPS.");
        return;
      }
    } catch {
      setError("Enter a valid webhook URL.");
      return;
    }

    setWebhooks((previous) => [
      ...previous,
      {
        id: Date.now(),
        ...webhookForm,
        status: "Active",
      },
    ]);

    setWebhookForm({
      name: "",
      event: "payment.success",
      url: "",
    });
    setShowWebhookForm(false);
    setError("");
    setNotice("Webhook added to the demo list.");
  };

  const toggleWebhook = (id) => {
    setWebhooks((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, status: item.status === "Active" ? "Inactive" : "Active" }
          : item
      )
    );
  };

  const deleteWebhook = (id) => {
    if (!window.confirm("Delete this webhook from the demo list?")) return;
    setWebhooks((previous) => previous.filter((item) => item.id !== id));
  };

  const addApiKey = (event) => {
    event.preventDefault();

    if (!apiKeyName.trim()) {
      setError("Enter an API key name.");
      return;
    }

    const demoKey = `mk_demo_${Math.random().toString(36).slice(2, 14)}`;

    setApiKeys((previous) => [
      ...previous,
      {
        id: Date.now(),
        name: apiKeyName.trim(),
        prefix: demoKey,
        created: new Date().toISOString().slice(0, 10),
        status: "Active",
      },
    ]);

    setApiKeyName("");
    setShowApiKeyForm(false);
    setError("");
    setNotice("Demo API key record created. This is not a usable or secure API credential.");
  };

  const toggleApiKey = (id) => {
    setApiKeys((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, status: item.status === "Active" ? "Revoked" : "Active" }
          : item
      )
    );
  };

  const deleteApiKey = (id) => {
    if (!window.confirm("Delete this demo API key record?")) return;
    setApiKeys((previous) => previous.filter((item) => item.id !== id));
  };

  const renderStatus = (status) => (
    <span className={`integration-status ${status.toLowerCase().replace(/\s+/g, "-")}`}>
      {status === "Connected" || status === "Active" ? (
        <CheckCircle2 size={12} />
      ) : (
        <AlertCircle size={12} />
      )}
      {status}
    </span>
  );

  const renderServices = () => (
    <>
      <div className="integration-summary">
        <div className="integration-summary-card">
          <div className="integration-summary-icon gold"><Plug size={20} /></div>
          <div><span>Total Services</span><strong>{integrations.length}</strong></div>
        </div>
        <div className="integration-summary-card">
          <div className="integration-summary-icon green"><CheckCircle2 size={20} /></div>
          <div><span>Connected</span><strong>{connectedCount}</strong></div>
        </div>
        <div className="integration-summary-card">
          <div className="integration-summary-icon orange"><Clock size={20} /></div>
          <div><span>Not Connected</span><strong>{integrations.length - connectedCount}</strong></div>
        </div>
      </div>

      <div className="integration-toolbar">
        <div className="integration-search">
          <Search size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search integrations..."
          />
        </div>

        <div className="integration-category-tabs">
          {categories.map((category) => (
            <button
              key={category}
              className={activeCategory === category ? "active" : ""}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="integration-grid">
        {filteredIntegrations.map((item) => {
          const iconMap = {
            Email: <Mail size={21} />,
            Messaging: <MessageCircle size={21} />,
            Payments: <CreditCard size={21} />,
            Storage: <Cloud size={21} />,
            Analytics: <BarChart3 size={21} />,
          };

          return (
            <div className="integration-card" key={item.id}>
              <div className="integration-card-top">
                <div className={`integration-provider-icon ${item.category.toLowerCase()}`}>
                  {iconMap[item.category] || <Globe size={21} />}
                </div>
                {renderStatus(item.status)}
              </div>

              <span className="integration-category-label">{item.category}</span>
              <h3>{item.name}</h3>
              <span className="integration-provider-name">{item.provider}</span>
              <p>{item.description}</p>

              <div className="integration-card-footer">
                <button onClick={() => openIntegration(item)}>
                  <Settings size={14} /> Configure
                </button>
                {item.status === "Connected" && (
                  <button
                    className="integration-disconnect-btn"
                    onClick={() => disconnectIntegration(item)}
                  >
                    Disconnect
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {!filteredIntegrations.length && (
          <div className="integration-empty">
            <Plug size={30} />
            <strong>No integrations found</strong>
            <span>Try another search or category.</span>
          </div>
        )}
      </div>
    </>
  );

  const renderWebhooks = () => (
    <div className="integration-panel">
      <div className="integration-panel-heading">
        <div>
          <h3>Webhook Endpoints</h3>
          <p>Manage outgoing event notifications to external applications.</p>
        </div>
        <button onClick={() => { setShowWebhookForm(!showWebhookForm); setError(""); }}>
          <Plus size={15} /> Add Webhook
        </button>
      </div>

      {showWebhookForm && (
        <form className="integration-inline-form" onSubmit={addWebhook}>
          <label>
            Webhook Name
            <input
              value={webhookForm.name}
              onChange={(event) => setWebhookForm({ ...webhookForm, name: event.target.value })}
              placeholder="Payment notification"
            />
          </label>
          <label>
            Event
            <select
              value={webhookForm.event}
              onChange={(event) => setWebhookForm({ ...webhookForm, event: event.target.value })}
            >
              <option value="payment.success">payment.success</option>
              <option value="payment.failed">payment.failed</option>
              <option value="client.created">client.created</option>
              <option value="license.created">license.created</option>
              <option value="subscription.renewed">subscription.renewed</option>
              <option value="ticket.created">ticket.created</option>
            </select>
          </label>
          <label className="integration-form-wide">
            HTTPS Endpoint URL
            <input
              value={webhookForm.url}
              onChange={(event) => setWebhookForm({ ...webhookForm, url: event.target.value })}
              placeholder="https://yourdomain.com/webhook"
            />
          </label>
          <div className="integration-form-actions">
            <button type="button" onClick={() => setShowWebhookForm(false)}>Cancel</button>
            <button type="submit"><Save size={14} /> Add Endpoint</button>
          </div>
        </form>
      )}

      <div className="integration-table-wrap">
        <table className="integration-table">
          <thead>
            <tr><th>WEBHOOK</th><th>EVENT</th><th>ENDPOINT</th><th>STATUS</th><th>ACTIONS</th></tr>
          </thead>
          <tbody>
            {webhooks.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.name}</strong></td>
                <td><code>{item.event}</code></td>
                <td className="integration-url-cell">{item.url}</td>
                <td>{renderStatus(item.status)}</td>
                <td>
                  <div className="integration-row-actions">
                    <button title="Toggle status" onClick={() => toggleWebhook(item.id)}>
                      <Power size={15} />
                    </button>
                    <button className="danger" title="Delete webhook" onClick={() => deleteWebhook(item.id)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!webhooks.length && (
              <tr><td colSpan="5" className="integration-table-empty">No webhook endpoints configured.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderApiKeys = () => (
    <div className="integration-panel">
      <div className="integration-panel-heading">
        <div>
          <h3>API Key Management</h3>
          <p>Maintain API credential records for authorised applications.</p>
        </div>
        <button onClick={() => { setShowApiKeyForm(!showApiKeyForm); setError(""); }}>
          <Plus size={15} /> Create API Key
        </button>
      </div>

      {showApiKeyForm && (
        <form className="integration-inline-form" onSubmit={addApiKey}>
          <label className="integration-form-wide">
            API Key Name
            <input
              value={apiKeyName}
              onChange={(event) => setApiKeyName(event.target.value)}
              placeholder="e.g. Client Portal API"
            />
          </label>
          <div className="integration-form-actions">
            <button type="button" onClick={() => setShowApiKeyForm(false)}>Cancel</button>
            <button type="submit"><KeyRound size={14} /> Create Record</button>
          </div>
        </form>
      )}

      <div className="integration-table-wrap">
        <table className="integration-table">
          <thead>
            <tr><th>KEY NAME</th><th>KEY PREFIX</th><th>CREATED DATE</th><th>STATUS</th><th>ACTIONS</th></tr>
          </thead>
          <tbody>
            {apiKeys.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.name}</strong></td>
                <td><code>{item.prefix}</code></td>
                <td>{item.created}</td>
                <td>{renderStatus(item.status)}</td>
                <td>
                  <div className="integration-row-actions">
                    <button title="Copy demo prefix" onClick={() => {
                      navigator.clipboard?.writeText(item.prefix);
                      setNotice("Demo key prefix copied, if clipboard access is available.");
                    }}>
                      <Copy size={15} />
                    </button>
                    <button title="Toggle status" onClick={() => toggleApiKey(item.id)}>
                      <Power size={15} />
                    </button>
                    <button className="danger" title="Delete record" onClick={() => deleteApiKey(item.id)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!apiKeys.length && (
              <tr><td colSpan="5" className="integration-table-empty">No API key records available.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="integration-security-note">
        <ShieldCheck size={17} />
        <span>These are demo key records only. Real API keys must be generated securely and stored encrypted on the backend. Never expose secret keys in frontend code.</span>
      </div>
    </div>
  );

  return (
    <div className="integrations-page">
      <div className="integrations-heading">
        <div>
          <span className="integrations-eyebrow">PLATFORM CONNECTIONS</span>
          <h1>Integrations</h1>
          <p>Connect external services, manage APIs and configure platform webhooks.</p>
        </div>
        <div className="integrations-heading-icon"><Plug size={23} /></div>
      </div>

      {notice && (
        <div className="integration-notice">
          <CheckCircle2 size={16} />
          <span>{notice}</span>
          <button onClick={() => setNotice("")}><X size={15} /></button>
        </div>
      )}

      {error && (
        <div className="integration-error">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button onClick={() => setError("")}><X size={15} /></button>
        </div>
      )}

      <div className="integration-main-tabs">
        <button className={activeTab === "Services" ? "active" : ""} onClick={() => setActiveTab("Services")}>
          <Plug size={15} /> Services
        </button>
        <button className={activeTab === "Webhooks" ? "active" : ""} onClick={() => setActiveTab("Webhooks")}>
          <Webhook size={15} /> Webhooks
        </button>
        <button className={activeTab === "API Keys" ? "active" : ""} onClick={() => setActiveTab("API Keys")}>
          <KeyRound size={15} /> API Keys
        </button>
      </div>

      {activeTab === "Services" && renderServices()}
      {activeTab === "Webhooks" && renderWebhooks()}
      {activeTab === "API Keys" && renderApiKeys()}

      <div className="integration-bottom-note">
        <ShieldCheck size={15} />
        <span>Integration credentials are not securely stored or connected by this frontend demo.</span>
      </div>

      {selectedIntegration && (
        <div className="integration-modal-overlay" onMouseDown={() => setSelectedIntegration(null)}>
          <div className="integration-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="integration-modal-header">
              <div>
                <span className="integrations-eyebrow">SERVICE CONFIGURATION</span>
                <h2>{selectedIntegration.name}</h2>
                <p>{selectedIntegration.description}</p>
              </div>
              <button onClick={() => setSelectedIntegration(null)}><X size={19} /></button>
            </div>

            <form onSubmit={saveIntegration}>
              <div className="integration-modal-fields">
                {selectedIntegration.fields.map((field) => (
                  <label key={field.key}>
                    {field.name}
                    <div className="integration-secret-field">
                      <input
                        type={field.secret && !showSecrets[field.key] ? "password" : "text"}
                        value={formValues[field.key] || ""}
                        onChange={(event) => updateFormValue(field.key, event.target.value)}
                        placeholder={field.placeholder}
                      />
                      {field.secret && (
                        <button
                          type="button"
                          title={showSecrets[field.key] ? "Hide value" : "Show value"}
                          onClick={() => setShowSecrets((previous) => ({
                            ...previous,
                            [field.key]: !previous[field.key],
                          }))}
                        >
                          {showSecrets[field.key] ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      )}
                    </div>
                  </label>
                ))}
              </div>

              <div className="integration-modal-warning">
                <ShieldCheck size={15} />
                Demo only: values entered here are held in temporary component state and are not sent to the provider.
              </div>

              <div className="integration-modal-footer">
                <button type="button" onClick={() => setSelectedIntegration(null)}>Cancel</button>
                <button type="submit"><Save size={15} /> Save Configuration</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Integrations;
