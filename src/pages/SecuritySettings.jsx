
import React, { useState } from "react";
import {
  ShieldCheck,
  Lock,
  KeyRound,
  Monitor,
  Smartphone,
  Globe,
  AlertTriangle,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  X,
  Eye,
  Clock,
  Activity,
  Fingerprint,
} from "lucide-react";
import "./SecuritySettings.css";

const defaultSettings = {
  minPasswordLength: "8",
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecial: true,
  passwordExpiry: "90",
  preventPasswordReuse: true,
  passwordHistory: "5",

  maxLoginAttempts: "5",
  lockoutDuration: "15",
  notifyFailedLogins: true,
  captchaAfterFailures: true,

  sessionTimeout: "30",
  maxConcurrentSessions: "3",
  rememberMe: false,
  forceLogoutOnPasswordChange: true,

  twoFactorEnabled: false,
  twoFactorForAdmins: true,
  twoFactorMethod: "Authenticator App",

  notifyNewDevice: true,
  notifyPasswordChange: true,
  notifySuspiciousLogin: true,
  notifyAccountLockout: true,

  restrictByIP: false,
};

const initialIPs = [
  {
    id: 1,
    address: "192.168.1.10",
    label: "Office Network",
    status: "Active",
  },
  {
    id: 2,
    address: "192.168.1.20",
    label: "Admin Workstation",
    status: "Active",
  },
];

const sections = [
  { id: "password", label: "Password Policy", icon: Lock },
  { id: "login", label: "Login Protection", icon: KeyRound },
  { id: "sessions", label: "Session Management", icon: Monitor },
  { id: "twofactor", label: "Two-Factor Authentication", icon: Smartphone },
  { id: "ip", label: "IP Access Control", icon: Globe },
  { id: "alerts", label: "Security Alerts", icon: AlertTriangle },
];

function SecuritySettings() {
  const [settings, setSettings] = useState(defaultSettings);
  const [ipList, setIpList] = useState(initialIPs);
  const [activeSection, setActiveSection] = useState("password");
  const [newIP, setNewIP] = useState("");
  const [newIPLabel, setNewIPLabel] = useState("");
  const [showIPForm, setShowIPForm] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const updateField = (event) => {
    const { name, value, checked, type } = event.target;

    setSettings((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setMessage("");
    setError("");
  };

  const validIPv4 = (value) => {
    const parts = value.trim().split(".");

    if (parts.length !== 4) return false;

    return parts.every((part) => {
      if (!/^\d{1,3}$/.test(part)) return false;
      const number = Number(part);
      return number >= 0 && number <= 255;
    });
  };

  const addIP = (event) => {
    event.preventDefault();

    const address = newIP.trim();

    if (!validIPv4(address)) {
      setError("Enter a valid IPv4 address.");
      return;
    }

    if (ipList.some((item) => item.address === address)) {
      setError("This IP address is already in the allowlist.");
      return;
    }

    setIpList((previous) => [
      ...previous,
      {
        id: Date.now(),
        address,
        label: newIPLabel.trim() || "Custom IP",
        status: "Active",
      },
    ]);

    setNewIP("");
    setNewIPLabel("");
    setShowIPForm(false);
    setError("");
    setMessage("IP address added to the demo allowlist.");
  };

  const removeIP = (id) => {
    const confirmed = window.confirm(
      "Remove this IP address from the demo allowlist?"
    );

    if (!confirmed) return;

    setIpList((previous) => previous.filter((item) => item.id !== id));
    setMessage("IP address removed from the demo allowlist.");
  };

  const saveSettings = (event) => {
    event.preventDefault();

    if (Number(settings.minPasswordLength) < 8 || Number(settings.minPasswordLength) > 32) {
      setError("Password length must be between 8 and 32 characters.");
      setActiveSection("password");
      return;
    }

    if (Number(settings.maxLoginAttempts) < 1 || Number(settings.maxLoginAttempts) > 20) {
      setError("Login attempts must be between 1 and 20.");
      setActiveSection("login");
      return;
    }

    if (Number(settings.sessionTimeout) < 5 || Number(settings.sessionTimeout) > 1440) {
      setError("Session timeout must be between 5 and 1440 minutes.");
      setActiveSection("sessions");
      return;
    }

    if (settings.restrictByIP && ipList.length === 0) {
      setError("Add at least one IP address before enabling IP restriction.");
      setActiveSection("ip");
      return;
    }

    setError("");
    setMessage("Security preferences updated in this session.");
  };

  const resetSettings = () => {
    const confirmed = window.confirm(
      "Reset security settings and IP allowlist to their default values?"
    );

    if (!confirmed) return;

    setSettings(defaultSettings);
    setIpList(initialIPs);
    setNewIP("");
    setNewIPLabel("");
    setShowIPForm(false);
    setActiveSection("password");
    setError("");
    setMessage("Default security preferences restored in this session.");
  };

  const Toggle = ({ name, title, description }) => (
    <div className="security-toggle-row">
      <div>
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
      <label className="security-switch">
        <input
          type="checkbox"
          name={name}
          checked={settings[name]}
          onChange={updateField}
        />
        <span />
      </label>
    </div>
  );

  const renderPasswordPolicy = () => (
    <div className="security-form-section">
      <div className="security-section-title">
        <div className="security-section-icon"><Lock size={19} /></div>
        <div>
          <h3>Password Policy</h3>
          <p>Define password complexity and password renewal rules.</p>
        </div>
      </div>

      <div className="security-form-grid">
        <label>
          Minimum Password Length
          <select
            name="minPasswordLength"
            value={settings.minPasswordLength}
            onChange={updateField}
          >
            {[8, 10, 12, 14, 16, 20, 24, 32].map((value) => (
              <option key={value} value={value}>{value} characters</option>
            ))}
          </select>
        </label>

        <label>
          Password Expiry
          <select
            name="passwordExpiry"
            value={settings.passwordExpiry}
            onChange={updateField}
          >
            <option value="30">Every 30 days</option>
            <option value="60">Every 60 days</option>
            <option value="90">Every 90 days</option>
            <option value="180">Every 180 days</option>
            <option value="0">Never expires</option>
          </select>
        </label>

        <label>
          Password History
          <select
            name="passwordHistory"
            value={settings.passwordHistory}
            onChange={updateField}
          >
            <option value="3">Last 3 passwords</option>
            <option value="5">Last 5 passwords</option>
            <option value="10">Last 10 passwords</option>
            <option value="15">Last 15 passwords</option>
          </select>
        </label>
      </div>

      <div className="security-subheading">Password Complexity</div>

      <div className="security-toggle-list">
        <Toggle
          name="requireUppercase"
          title="Require Uppercase Letters"
          description="Password must contain at least one uppercase letter (A–Z)."
        />
        <Toggle
          name="requireLowercase"
          title="Require Lowercase Letters"
          description="Password must contain at least one lowercase letter (a–z)."
        />
        <Toggle
          name="requireNumbers"
          title="Require Numbers"
          description="Password must contain at least one number (0–9)."
        />
        <Toggle
          name="requireSpecial"
          title="Require Special Characters"
          description="Password must contain a special character."
        />
        <Toggle
          name="preventPasswordReuse"
          title="Prevent Password Reuse"
          description="Do not allow users to reuse passwords from their password history."
        />
      </div>
    </div>
  );

  const renderLoginProtection = () => (
    <div className="security-form-section">
      <div className="security-section-title">
        <div className="security-section-icon"><KeyRound size={19} /></div>
        <div>
          <h3>Login Protection</h3>
          <p>Control repeated failed login attempts and suspicious access.</p>
        </div>
      </div>

      <div className="security-form-grid">
        <label>
          Maximum Failed Login Attempts
          <select
            name="maxLoginAttempts"
            value={settings.maxLoginAttempts}
            onChange={updateField}
          >
            {[3, 5, 6, 8, 10, 15, 20].map((value) => (
              <option key={value} value={value}>{value} attempts</option>
            ))}
          </select>
        </label>

        <label>
          Account Lockout Duration
          <select
            name="lockoutDuration"
            value={settings.lockoutDuration}
            onChange={updateField}
          >
            <option value="5">5 minutes</option>
            <option value="15">15 minutes</option>
            <option value="30">30 minutes</option>
            <option value="60">1 hour</option>
            <option value="1440">24 hours</option>
          </select>
        </label>
      </div>

      <div className="security-subheading">Login Security Options</div>

      <div className="security-toggle-list">
        <Toggle
          name="notifyFailedLogins"
          title="Failed Login Alerts"
          description="Send a security alert when repeated login attempts fail."
        />
        <Toggle
          name="captchaAfterFailures"
          title="Additional Verification After Failed Attempts"
          description="Request an additional verification step after repeated failures."
        />
      </div>
    </div>
  );

  const renderSessions = () => (
    <div className="security-form-section">
      <div className="security-section-title">
        <div className="security-section-icon"><Monitor size={19} /></div>
        <div>
          <h3>Session Management</h3>
          <p>Configure session duration and concurrent login preferences.</p>
        </div>
      </div>

      <div className="security-form-grid">
        <label>
          Session Timeout
          <select
            name="sessionTimeout"
            value={settings.sessionTimeout}
            onChange={updateField}
          >
            <option value="5">5 minutes</option>
            <option value="15">15 minutes</option>
            <option value="30">30 minutes</option>
            <option value="60">1 hour</option>
            <option value="120">2 hours</option>
            <option value="480">8 hours</option>
            <option value="1440">24 hours</option>
          </select>
        </label>

        <label>
          Maximum Concurrent Sessions
          <select
            name="maxConcurrentSessions"
            value={settings.maxConcurrentSessions}
            onChange={updateField}
          >
            <option value="1">1 device</option>
            <option value="2">2 devices</option>
            <option value="3">3 devices</option>
            <option value="5">5 devices</option>
            <option value="10">10 devices</option>
          </select>
        </label>
      </div>

      <div className="security-toggle-list">
        <Toggle
          name="rememberMe"
          title="Allow Remember Me"
          description="Allow users to request longer-lived login sessions."
        />
        <Toggle
          name="forceLogoutOnPasswordChange"
          title="Force Logout After Password Change"
          description="Require users to sign in again after changing their password."
        />
      </div>

      <div className="security-info-box">
        <Clock size={17} />
        <span>Session timeout is a preferred configuration. Actual session expiry must be enforced by the authentication backend.</span>
      </div>
    </div>
  );

  const renderTwoFactor = () => (
    <div className="security-form-section">
      <div className="security-section-title">
        <div className="security-section-icon"><Fingerprint size={19} /></div>
        <div>
          <h3>Two-Factor Authentication</h3>
          <p>Configure additional verification preferences for platform accounts.</p>
        </div>
      </div>

      <div className="security-2fa-banner">
        <div className="security-2fa-icon"><ShieldCheck size={26} /></div>
        <div>
          <strong>Two-factor authentication preferences</strong>
          <p>Additional verification can help protect accounts even if a password is compromised.</p>
        </div>
      </div>

      <div className="security-toggle-list">
        <Toggle
          name="twoFactorEnabled"
          title="Enable Two-Factor Authentication"
          description="Set two-factor authentication as a platform-wide preference."
        />
        <Toggle
          name="twoFactorForAdmins"
          title="Require 2FA for Admin Roles"
          description="Require additional verification for Super Admin and Admin accounts."
        />
      </div>

      <div className="security-form-grid security-2fa-method">
        <label>
          Preferred Authentication Method
          <select
            name="twoFactorMethod"
            value={settings.twoFactorMethod}
            onChange={updateField}
          >
            <option>Authenticator App</option>
            <option>Email OTP</option>
            <option>SMS OTP</option>
          </select>
        </label>
      </div>

      <div className="security-info-box">
        <AlertTriangle size={17} />
        <span>This page only stores the preference in frontend state. OTP generation, verification, backup codes and account enforcement require backend implementation.</span>
      </div>
    </div>
  );

  const renderIPControl = () => (
    <div className="security-form-section">
      <div className="security-section-title">
        <div className="security-section-icon"><Globe size={19} /></div>
        <div>
          <h3>IP Access Control</h3>
          <p>Maintain an allowlist of network addresses for restricted access.</p>
        </div>
      </div>

      <div className="security-toggle-list">
        <Toggle
          name="restrictByIP"
          title="Enable IP Restriction"
          description="Configure the platform to allow access only from approved IP addresses."
        />
      </div>

      {settings.restrictByIP && (
        <div className="security-warning-box">
          <AlertTriangle size={17} />
          <span>Enabling this setting without backend safeguards could lock users out. This demo does not enforce IP restrictions.</span>
        </div>
      )}

      <div className="security-ip-heading">
        <div>
          <h4>IP Allowlist</h4>
          <p>{ipList.length} configured addresses</p>
        </div>

        <button
          type="button"
          className="security-add-ip-btn"
          onClick={() => {
            setShowIPForm((previous) => !previous);
            setError("");
          }}
        >
          <Plus size={15} /> Add IP Address
        </button>
      </div>

      {showIPForm && (
        <form className="security-ip-form" onSubmit={addIP}>
          <label>
            IP Address
            <input
              value={newIP}
              onChange={(event) => setNewIP(event.target.value)}
              placeholder="192.168.1.100"
            />
          </label>
          <label>
            Label
            <input
              value={newIPLabel}
              onChange={(event) => setNewIPLabel(event.target.value)}
              placeholder="Office Network"
            />
          </label>
          <div className="security-ip-form-actions">
            <button type="button" onClick={() => setShowIPForm(false)}>Cancel</button>
            <button type="submit"><Plus size={14} /> Add</button>
          </div>
        </form>
      )}

      <div className="security-ip-list">
        {ipList.length ? ipList.map((item) => (
          <div className="security-ip-row" key={item.id}>
            <div className="security-ip-icon"><Globe size={17} /></div>
            <div className="security-ip-details">
              <strong>{item.address}</strong>
              <span>{item.label}</span>
            </div>
            <span className="security-ip-status">{item.status}</span>
            <button
              type="button"
              className="security-delete-ip"
              title="Remove IP"
              onClick={() => removeIP(item.id)}
            >
              <Trash2 size={15} />
            </button>
          </div>
        )) : (
          <div className="security-ip-empty">No IP addresses configured.</div>
        )}
      </div>
    </div>
  );

  const renderAlerts = () => (
    <div className="security-form-section">
      <div className="security-section-title">
        <div className="security-section-icon"><AlertTriangle size={19} /></div>
        <div>
          <h3>Security Alerts</h3>
          <p>Choose which security-related events should generate alerts.</p>
        </div>
      </div>

      <div className="security-toggle-list">
        <Toggle
          name="notifyNewDevice"
          title="New Device Login"
          description="Alert when an account signs in from a new device."
        />
        <Toggle
          name="notifyPasswordChange"
          title="Password Changes"
          description="Alert when a user changes their password."
        />
        <Toggle
          name="notifySuspiciousLogin"
          title="Suspicious Login Activity"
          description="Alert on unusual or suspicious login patterns."
        />
        <Toggle
          name="notifyAccountLockout"
          title="Account Lockout"
          description="Alert when an account is locked after failed login attempts."
        />
      </div>

      <div className="security-info-box">
        <Activity size={17} />
        <span>Security alert delivery through email, SMS or in-app notifications must be connected to the notification service.</span>
      </div>
    </div>
  );

  const renderActiveSection = () => {
    switch (activeSection) {
      case "password": return renderPasswordPolicy();
      case "login": return renderLoginProtection();
      case "sessions": return renderSessions();
      case "twofactor": return renderTwoFactor();
      case "ip": return renderIPControl();
      case "alerts": return renderAlerts();
      default: return renderPasswordPolicy();
    }
  };

  return (
    <div className="security-settings-page">
      <div className="security-heading">
        <div>
          <span className="security-eyebrow">SYSTEM SECURITY CENTRE</span>
          <h1>Security Settings</h1>
          <p>Manage authentication rules, account protection and security preferences.</p>
        </div>

        <button type="button" className="security-reset-btn" onClick={resetSettings}>
          <RotateCcw size={15} /> Reset Defaults
        </button>
      </div>

      <div className="security-summary">
        <div className="security-summary-icon"><ShieldCheck size={23} /></div>
        <div>
          <strong>Security configuration</strong>
          <span>Configure your platform's preferred security controls. Enforcement requires backend integration.</span>
        </div>
        <span className="security-demo-label">DEMO MODE</span>
      </div>

      <div className="security-layout">
        <aside className="security-sidebar">
          <div className="security-sidebar-heading">SECURITY MENU</div>

          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <button
                key={section.id}
                type="button"
                className={`security-sidebar-item ${activeSection === section.id ? "active" : ""}`}
                onClick={() => {
                  setActiveSection(section.id);
                  setMessage("");
                  setError("");
                }}
              >
                <Icon size={17} />
                <span>{section.label}</span>
              </button>
            );
          })}

          <div className="security-sidebar-note">
            <ShieldCheck size={17} />
            <span>Security controls should be reviewed regularly by authorised administrators.</span>
          </div>
        </aside>

        <main className="security-content">
          <form onSubmit={saveSettings}>
            {renderActiveSection()}

            {error && <div className="security-error"><AlertTriangle size={15} /> {error}</div>}

            {message && <div className="security-success"><CheckCircle2 size={15} /> {message}</div>}

            <div className="security-save-footer">
              <span>Changes are stored only in this page session.</span>
              <button type="submit" className="security-save-btn">
                <Save size={16} /> Save Security Settings
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}

export default SecuritySettings;
