
import React, { useState } from "react";
import {
  Bot,
  Settings,
  Brain,
  Database,
  ShieldCheck,
  Gauge,
  Workflow,
  Save,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  FileText,
  Globe,
  Eye,
  EyeOff,
  X,
  Power,
  RefreshCw,
  MessageSquare,
  Sparkles,
  Lock,
} from "lucide-react";
import "./AIAssistantSettings.css";

const initialSettings = {
  assistantName: "ManjalKaru AI",
  enabled: true,
  welcomeMessage: "Hello! How can I help you today?",
  defaultLanguage: "English",
  responseStyle: "Professional & Friendly",
  temperature: "0.7",
  maxResponseLength: "Medium",
  fallbackMessage: "I'm unable to answer that right now. Please contact support.",
  provider: "OpenAI",
  model: "gpt-4.1",
  apiKey: "",
  endpoint: "",
  dailyLimit: "1000",
  monthlyLimit: "25000",
  maxTokens: "2000",
  usageAlerts: true,
  approvalRequired: true,
  allowExternalData: false,
  saveConversationHistory: true,
  allowFileKnowledge: true,
};

const initialKnowledge = [
  {
    id: 1,
    name: "ManjalKaru Company Profile",
    type: "PDF",
    source: "Company Documents",
    status: "Indexed",
    updated: "2026-12-01",
  },
  {
    id: 2,
    name: "Product Documentation",
    type: "PDF",
    source: "Product Library",
    status: "Pending",
    updated: "2026-12-02",
  },
  {
    id: 3,
    name: "Internal FAQs",
    type: "Text",
    source: "Knowledge Entry",
    status: "Indexed",
    updated: "2026-12-03",
  },
];

const initialPermissions = [
  { id: "dashboard", name: "Dashboard", description: "View platform summary", enabled: true },
  { id: "organizations", name: "Organizations", description: "Access organization information", enabled: true },
  { id: "projects", name: "Projects", description: "Access project information", enabled: true },
  { id: "clients", name: "Clients", description: "Access client records", enabled: true },
  { id: "products", name: "Products", description: "Access product information", enabled: true },
  { id: "sales", name: "Sales", description: "View sales information", enabled: false },
  { id: "employees", name: "Employees", description: "Access employee information", enabled: false },
  { id: "payments", name: "Payments & Invoices", description: "Access billing information", enabled: false },
  { id: "licenses", name: "License Management", description: "Access license information", enabled: true },
  { id: "support", name: "Support Tickets", description: "View support ticket information", enabled: true },
  { id: "reports", name: "Reports & Analytics", description: "Access business reports", enabled: false },
  { id: "settings", name: "System Settings", description: "Access platform settings", enabled: false },
];

const initialRules = [
  {
    id: 1,
    name: "New Support Ticket",
    trigger: "support.ticket.created",
    action: "Prepare a ticket summary",
    status: "Active",
  },
  {
    id: 2,
    name: "License Expiry Reminder",
    trigger: "license.expiring",
    action: "Prepare an expiry notification",
    status: "Inactive",
  },
];

const tabs = [
  { id: "general", label: "General", icon: Settings },
  { id: "provider", label: "AI Provider", icon: Brain },
  { id: "knowledge", label: "Knowledge Base", icon: Database },
  { id: "permissions", label: "Permissions", icon: ShieldCheck },
  { id: "usage", label: "Usage & Limits", icon: Gauge },
  { id: "automation", label: "Automation", icon: Workflow },
];

function AIAssistantSettings() {
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState(initialSettings);
  const [knowledge, setKnowledge] = useState(initialKnowledge);
  const [permissions, setPermissions] = useState(initialPermissions);
  const [rules, setRules] = useState(initialRules);
  const [showApiKey, setShowApiKey] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [showKnowledgeForm, setShowKnowledgeForm] = useState(false);
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [knowledgeForm, setKnowledgeForm] = useState({
    name: "",
    type: "PDF",
    source: "Company Documents",
  });
  const [ruleForm, setRuleForm] = useState({
    name: "",
    trigger: "support.ticket.created",
    action: "",
  });

  const updateSetting = (key, value) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const saveSettings = () => {
    setNotice("AI assistant settings updated in this session.");
    setError("");
  };

  const togglePermission = (id) => {
    setPermissions((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      )
    );
  };

  const addKnowledge = (event) => {
    event.preventDefault();

    if (!knowledgeForm.name.trim()) {
      setError("Enter a knowledge source name.");
      return;
    }

    setKnowledge((previous) => [
      ...previous,
      {
        id: Date.now(),
        ...knowledgeForm,
        status: "Pending",
        updated: new Date().toISOString().slice(0, 10),
      },
    ]);

    setKnowledgeForm({
      name: "",
      type: "PDF",
      source: "Company Documents",
    });
    setShowKnowledgeForm(false);
    setError("");
    setNotice("Knowledge source added to the demo list. It has not been uploaded or indexed.");
  };

  const removeKnowledge = (id) => {
    if (!window.confirm("Remove this knowledge source from the demo list?")) return;
    setKnowledge((previous) => previous.filter((item) => item.id !== id));
  };

  const addRule = (event) => {
    event.preventDefault();

    if (!ruleForm.name.trim() || !ruleForm.action.trim()) {
      setError("Enter an automation name and action.");
      return;
    }

    setRules((previous) => [
      ...previous,
      {
        id: Date.now(),
        ...ruleForm,
        status: "Inactive",
      },
    ]);

    setRuleForm({
      name: "",
      trigger: "support.ticket.created",
      action: "",
    });
    setShowRuleForm(false);
    setError("");
    setNotice("Automation rule added as Inactive. Backend workflow is not connected.");
  };

  const toggleRule = (id) => {
    setRules((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, status: item.status === "Active" ? "Inactive" : "Active" }
          : item
      )
    );
  };

  const deleteRule = (id) => {
    if (!window.confirm("Delete this automation rule?")) return;
    setRules((previous) => previous.filter((item) => item.id !== id));
  };

  const renderToggle = (checked, onChange, label, description) => (
    <div className="ai-setting-row">
      <div className="ai-setting-row-text">
        <strong>{label}</strong>
        <span>{description}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`ai-switch ${checked ? "on" : ""}`}
        onClick={onChange}
      >
        <span />
      </button>
    </div>
  );

  const renderGeneral = () => (
    <div className="ai-settings-content">
      <div className="ai-section-heading">
        <div>
          <h3>General Configuration</h3>
          <p>Configure the assistant identity and default response behaviour.</p>
        </div>
      </div>

      <div className="ai-config-card">
        <div className="ai-config-card-heading">
          <div className="ai-config-icon"><Bot size={19} /></div>
          <div>
            <h4>Assistant Identity</h4>
            <p>Basic information displayed to users.</p>
          </div>
        </div>

        <div className="ai-form-grid">
          <label>
            Assistant Name
            <input
              value={settings.assistantName}
              onChange={(event) => updateSetting("assistantName", event.target.value)}
              placeholder="Enter assistant name"
            />
          </label>

          <label>
            Default Language
            <select
              value={settings.defaultLanguage}
              onChange={(event) => updateSetting("defaultLanguage", event.target.value)}
            >
              <option>English</option>
              <option>Tamil</option>
              <option>Hindi</option>
              <option>Malayalam</option>
              <option>Telugu</option>
              <option>Kannada</option>
            </select>
          </label>

          <label className="ai-full-width">
            Welcome Message
            <textarea
              rows="3"
              value={settings.welcomeMessage}
              onChange={(event) => updateSetting("welcomeMessage", event.target.value)}
              placeholder="Enter welcome message"
            />
          </label>
        </div>
      </div>

      <div className="ai-config-card">
        <div className="ai-config-card-heading">
          <div className="ai-config-icon"><MessageSquare size={19} /></div>
          <div>
            <h4>Response Behaviour</h4>
            <p>Choose how the assistant communicates.</p>
          </div>
        </div>

        <div className="ai-form-grid">
          <label>
            Response Style
            <select
              value={settings.responseStyle}
              onChange={(event) => updateSetting("responseStyle", event.target.value)}
            >
              <option>Professional & Friendly</option>
              <option>Professional</option>
              <option>Concise</option>
              <option>Detailed</option>
              <option>Conversational</option>
            </select>
          </label>

          <label>
            Maximum Response Length
            <select
              value={settings.maxResponseLength}
              onChange={(event) => updateSetting("maxResponseLength", event.target.value)}
            >
              <option>Short</option>
              <option>Medium</option>
              <option>Long</option>
            </select>
          </label>

          <label className="ai-full-width">
            Fallback Message
            <textarea
              rows="3"
              value={settings.fallbackMessage}
              onChange={(event) => updateSetting("fallbackMessage", event.target.value)}
            />
          </label>
        </div>
      </div>

      <div className="ai-config-card">
        <div className="ai-config-card-heading">
          <div className="ai-config-icon"><Power size={19} /></div>
          <div>
            <h4>Assistant Availability</h4>
            <p>Control whether the AI assistant is available to authorised users.</p>
          </div>
        </div>

        {renderToggle(
          settings.enabled,
          () => updateSetting("enabled", !settings.enabled),
          "Enable AI Assistant",
          "Allow authorised users to access the assistant."
        )}
      </div>
    </div>
  );

  const renderProvider = () => (
    <div className="ai-settings-content">
      <div className="ai-section-heading">
        <div>
          <h3>AI Provider Configuration</h3>
          <p>Select the AI service and configure its connection details.</p>
        </div>
      </div>

      <div className="ai-provider-warning">
        <Lock size={16} />
        <span>Provider credentials must be stored securely on the backend. Do not place production API keys in frontend code.</span>
      </div>

      <div className="ai-config-card">
        <div className="ai-config-card-heading">
          <div className="ai-config-icon"><Brain size={19} /></div>
          <div>
            <h4>Provider Details</h4>
            <p>Choose the provider and model used by the assistant.</p>
          </div>
        </div>

        <div className="ai-form-grid">
          <label>
            AI Provider
            <select
              value={settings.provider}
              onChange={(event) => updateSetting("provider", event.target.value)}
            >
              <option>OpenAI</option>
              <option>Google Gemini</option>
              <option>Anthropic Claude</option>
              <option>Azure OpenAI</option>
              <option>Custom API</option>
            </select>
          </label>

          <label>
            Model
            <select
              value={settings.model}
              onChange={(event) => updateSetting("model", event.target.value)}
            >
              <option value="gpt-4.1">GPT-4.1</option>
              <option value="gpt-4.1-mini">GPT-4.1 Mini</option>
              <option value="gpt-4.1-nano">GPT-4.1 Nano</option>
              <option value="provider-default">Provider Default</option>
              <option value="custom">Custom Model</option>
            </select>
          </label>

          <label className="ai-full-width">
            API Key
            <div className="ai-secret-input">
              <input
                type={showApiKey ? "text" : "password"}
                value={settings.apiKey}
                onChange={(event) => updateSetting("apiKey", event.target.value)}
                placeholder="Enter provider API key"
                autoComplete="off"
              />
              <button type="button" onClick={() => setShowApiKey(!showApiKey)}>
                {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <label className="ai-full-width">
            Custom API Endpoint
            <input
              value={settings.endpoint}
              onChange={(event) => updateSetting("endpoint", event.target.value)}
              placeholder="Optional provider endpoint URL"
            />
          </label>

          <label>
            Temperature
            <input
              type="number"
              min="0"
              max="2"
              step="0.1"
              value={settings.temperature}
              onChange={(event) => updateSetting("temperature", event.target.value)}
            />
            <small>Demo value range: 0 to 2</small>
          </label>

          <label>
            Maximum Output Tokens
            <input
              type="number"
              min="100"
              max="32000"
              value={settings.maxTokens}
              onChange={(event) => updateSetting("maxTokens", event.target.value)}
            />
          </label>
        </div>
      </div>
    </div>
  );

  const renderKnowledge = () => (
    <div className="ai-settings-content">
      <div className="ai-section-heading">
        <div>
          <h3>Knowledge Base</h3>
          <p>Manage the information sources that the assistant may use.</p>
        </div>
        <button className="ai-primary-btn" onClick={() => { setShowKnowledgeForm(!showKnowledgeForm); setError(""); }}>
          <Plus size={15} /> Add Source
        </button>
      </div>

      <div className="ai-knowledge-info">
        <Database size={19} />
        <div>
          <strong>Knowledge source library</strong>
          <span>Documents and entries can be indexed by the backend for retrieval. Adding a record here does not upload or process a file.</span>
        </div>
      </div>

      {showKnowledgeForm && (
        <form className="ai-inline-form" onSubmit={addKnowledge}>
          <label>
            Source Name
            <input
              value={knowledgeForm.name}
              onChange={(event) => setKnowledgeForm({ ...knowledgeForm, name: event.target.value })}
              placeholder="Enter source name"
            />
          </label>
          <label>
            Source Type
            <select
              value={knowledgeForm.type}
              onChange={(event) => setKnowledgeForm({ ...knowledgeForm, type: event.target.value })}
            >
              <option>PDF</option>
              <option>DOCX</option>
              <option>Text</option>
              <option>Website</option>
              <option>FAQ</option>
            </select>
          </label>
          <label>
            Source Group
            <select
              value={knowledgeForm.source}
              onChange={(event) => setKnowledgeForm({ ...knowledgeForm, source: event.target.value })}
            >
              <option>Company Documents</option>
              <option>Product Library</option>
              <option>Internal Policies</option>
              <option>Knowledge Entry</option>
              <option>Website Content</option>
            </select>
          </label>
          <div className="ai-inline-actions">
            <button type="button" onClick={() => setShowKnowledgeForm(false)}>Cancel</button>
            <button type="submit"><Save size={14} /> Add Source</button>
          </div>
        </form>
      )}

      <div className="ai-knowledge-list">
        {knowledge.map((item) => (
          <div className="ai-knowledge-item" key={item.id}>
            <div className="ai-knowledge-file-icon"><FileText size={19} /></div>
            <div className="ai-knowledge-details">
              <strong>{item.name}</strong>
              <span>{item.type} · {item.source} · Updated {item.updated}</span>
            </div>
            <span className={`ai-status ${item.status.toLowerCase()}`}>{item.status}</span>
            <button className="ai-icon-button danger" title="Remove source" onClick={() => removeKnowledge(item.id)}>
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        {!knowledge.length && (
          <div className="ai-empty-state">No knowledge sources added yet.</div>
        )}
      </div>

      <div className="ai-config-card">
        <div className="ai-config-card-heading">
          <div className="ai-config-icon"><Globe size={19} /></div>
          <div>
            <h4>Knowledge Access</h4>
            <p>Control the source types available to the assistant.</p>
          </div>
        </div>

        {renderToggle(
          settings.allowFileKnowledge,
          () => updateSetting("allowFileKnowledge", !settings.allowFileKnowledge),
          "Allow Document Knowledge",
          "Allow the backend to retrieve information from approved documents."
        )}
        {renderToggle(
          settings.allowExternalData,
          () => updateSetting("allowExternalData", !settings.allowExternalData),
          "Allow External Data Sources",
          "Permit approved external data sources when backend integration is available."
        )}
      </div>
    </div>
  );

  const renderPermissions = () => (
    <div className="ai-settings-content">
      <div className="ai-section-heading">
        <div>
          <h3>Module Permissions</h3>
          <p>Choose which platform modules the assistant may access.</p>
        </div>
      </div>

      <div className="ai-permission-warning">
        <ShieldCheck size={17} />
        <span>These are configuration preferences only. Actual access must be checked by the backend for every request using the signed-in user's role and permissions.</span>
      </div>

      <div className="ai-permission-list">
        {permissions.map((item) => (
          <div className="ai-permission-item" key={item.id}>
            <div className="ai-permission-symbol"><Lock size={16} /></div>
            <div className="ai-permission-details">
              <strong>{item.name}</strong>
              <span>{item.description}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={item.enabled}
              className={`ai-switch ${item.enabled ? "on" : ""}`}
              onClick={() => togglePermission(item.id)}
            >
              <span />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const renderUsage = () => (
    <div className="ai-settings-content">
      <div className="ai-section-heading">
        <div>
          <h3>Usage & Limits</h3>
          <p>Set assistant usage thresholds and notification preferences.</p>
        </div>
      </div>

      <div className="ai-usage-cards">
        <div className="ai-usage-card">
          <span>Today's Requests</span>
          <strong>0</strong>
          <small>Demo usage data</small>
        </div>
        <div className="ai-usage-card">
          <span>This Month</span>
          <strong>0</strong>
          <small>Demo usage data</small>
        </div>
        <div className="ai-usage-card">
          <span>Estimated Tokens</span>
          <strong>0</strong>
          <small>Demo usage data</small>
        </div>
      </div>

      <div className="ai-config-card">
        <div className="ai-config-card-heading">
          <div className="ai-config-icon"><Gauge size={19} /></div>
          <div>
            <h4>Usage Limits</h4>
            <p>Set maximum request limits for the assistant.</p>
          </div>
        </div>

        <div className="ai-form-grid">
          <label>
            Daily Request Limit
            <input
              type="number"
              min="1"
              value={settings.dailyLimit}
              onChange={(event) => updateSetting("dailyLimit", event.target.value)}
            />
          </label>
          <label>
            Monthly Request Limit
            <input
              type="number"
              min="1"
              value={settings.monthlyLimit}
              onChange={(event) => updateSetting("monthlyLimit", event.target.value)}
            />
          </label>
          <label>
            Maximum Tokens Per Response
            <input
              type="number"
              min="100"
              value={settings.maxTokens}
              onChange={(event) => updateSetting("maxTokens", event.target.value)}
            />
          </label>
        </div>
      </div>

      <div className="ai-config-card">
        <div className="ai-config-card-heading">
          <div className="ai-config-icon"><AlertCircle size={19} /></div>
          <div>
            <h4>Usage Preferences</h4>
            <p>Configure alerts and conversation history preferences.</p>
          </div>
        </div>

        {renderToggle(
          settings.usageAlerts,
          () => updateSetting("usageAlerts", !settings.usageAlerts),
          "Usage Limit Alerts",
          "Notify administrators when usage approaches configured limits."
        )}
        {renderToggle(
          settings.saveConversationHistory,
          () => updateSetting("saveConversationHistory", !settings.saveConversationHistory),
          "Save Conversation History",
          "Allow conversation history to be retained according to the platform's data policy."
        )}
        {renderToggle(
          settings.approvalRequired,
          () => updateSetting("approvalRequired", !settings.approvalRequired),
          "Require Approval for Sensitive Actions",
          "Require authorised human approval before sensitive actions are executed."
        )}
      </div>
    </div>
  );

  const renderAutomation = () => (
    <div className="ai-settings-content">
      <div className="ai-section-heading">
        <div>
          <h3>Automation Rules</h3>
          <p>Define events that can trigger AI-assisted workflows.</p>
        </div>
        <button className="ai-primary-btn" onClick={() => { setShowRuleForm(!showRuleForm); setError(""); }}>
          <Plus size={15} /> Add Rule
        </button>
      </div>

      <div className="ai-automation-info">
        <Sparkles size={18} />
        <span>Automation rules are only saved in local demo state. They will not execute until connected to a backend workflow engine.</span>
      </div>

      {showRuleForm && (
        <form className="ai-inline-form" onSubmit={addRule}>
          <label>
            Rule Name
            <input
              value={ruleForm.name}
              onChange={(event) => setRuleForm({ ...ruleForm, name: event.target.value })}
              placeholder="Enter rule name"
            />
          </label>
          <label>
            Trigger Event
            <select
              value={ruleForm.trigger}
              onChange={(event) => setRuleForm({ ...ruleForm, trigger: event.target.value })}
            >
              <option value="support.ticket.created">support.ticket.created</option>
              <option value="license.expiring">license.expiring</option>
              <option value="payment.failed">payment.failed</option>
              <option value="client.created">client.created</option>
              <option value="employee.joined">employee.joined</option>
            </select>
          </label>
          <label className="ai-full-width">
            Assistant Action
            <input
              value={ruleForm.action}
              onChange={(event) => setRuleForm({ ...ruleForm, action: event.target.value })}
              placeholder="Describe what the assistant should prepare"
            />
          </label>
          <div className="ai-inline-actions">
            <button type="button" onClick={() => setShowRuleForm(false)}>Cancel</button>
            <button type="submit"><Save size={14} /> Add Rule</button>
          </div>
        </form>
      )}

      <div className="ai-rule-list">
        {rules.map((rule) => (
          <div className="ai-rule-item" key={rule.id}>
            <div className="ai-rule-icon"><Workflow size={18} /></div>
            <div className="ai-rule-details">
              <strong>{rule.name}</strong>
              <span>Trigger: {rule.trigger}</span>
              <small>Action: {rule.action}</small>
            </div>
            <span className={`ai-status ${rule.status.toLowerCase()}`}>{rule.status}</span>
            <button className="ai-icon-button" title="Toggle rule" onClick={() => toggleRule(rule.id)}>
              <Power size={15} />
            </button>
            <button className="ai-icon-button danger" title="Delete rule" onClick={() => deleteRule(rule.id)}>
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        {!rules.length && (
          <div className="ai-empty-state">No automation rules created yet.</div>
        )}
      </div>
    </div>
  );

  const renderActiveTab = () => {
    switch (activeTab) {
      case "general": return renderGeneral();
      case "provider": return renderProvider();
      case "knowledge": return renderKnowledge();
      case "permissions": return renderPermissions();
      case "usage": return renderUsage();
      case "automation": return renderAutomation();
      default: return renderGeneral();
    }
  };

  return (
    <div className="ai-settings-page">
      <div className="ai-page-header">
        <div>
          <span className="ai-eyebrow">INTELLIGENCE & AUTOMATION</span>
          <h1>AI Assistant Settings</h1>
          <p>Configure your platform AI assistant, knowledge access and automation behaviour.</p>
        </div>
        <div className="ai-header-icon"><Bot size={25} /></div>
      </div>

      {notice && (
        <div className="ai-alert success">
          <CheckCircle2 size={16} />
          <span>{notice}</span>
          <button onClick={() => setNotice("")}><X size={15} /></button>
        </div>
      )}

      {error && (
        <div className="ai-alert error">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button onClick={() => setError("")}><X size={15} /></button>
        </div>
      )}

      <div className="ai-overview-strip">
        <div className="ai-overview-left">
          <div className="ai-overview-avatar"><Bot size={23} /></div>
          <div>
            <strong>{settings.assistantName || "AI Assistant"}</strong>
            <span>Platform assistant configuration</span>
          </div>
        </div>
        <span className={`ai-main-status ${settings.enabled ? "enabled" : "disabled"}`}>
          <span />
          {settings.enabled ? "Enabled" : "Disabled"}
        </span>
      </div>

      <div className="ai-workspace">
        <aside className="ai-sidebar-tabs">
          <div className="ai-sidebar-title">CONFIGURATION</div>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                className={activeTab === tab.id ? "active" : ""}
                onClick={() => {
                  setActiveTab(tab.id);
                  setError("");
                }}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="ai-main-content">
          {renderActiveTab()}

          <div className="ai-save-footer">
            <span>Changes are held in this browser session only.</span>
            <button onClick={saveSettings}>
              <Save size={15} /> Save Settings
            </button>
          </div>
        </main>
      </div>

      <div className="ai-security-footer">
        <ShieldCheck size={16} />
        <span>AI access, provider credentials, user permissions and automation execution must be validated securely on the server.</span>
      </div>
    </div>
  );
}

export default AIAssistantSettings;
