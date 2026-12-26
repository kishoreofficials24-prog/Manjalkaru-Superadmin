
import React, { useState } from "react";
import {
  Building2,
  Palette,
  Globe,
  Phone,
  Settings,
  Save,
  RotateCcw,
  Upload,
  Image as ImageIcon,
  Mail,
  MapPin,
  Clock,
  CalendarDays,
  IndianRupee,
  CheckCircle2,
  X,
} from "lucide-react";
import {
  // existing icons...
  ShieldCheck,
} from "lucide-react";
import "./GeneralSettings.css";

const defaultSettings = {
  companyName: "ManjalKaru",
  legalName: "ManjalKaru Technologies",
  tagline: "Technology for Growing Businesses",
  registrationNumber: "",
  website: "",
  email: "",
  phone: "",
  alternatePhone: "",
  address: "",
  city: "Natham",
  state: "Tamil Nadu",
  country: "India",
  postalCode: "",
  currency: "INR",
  currencySymbol: "₹",
  timezone: "Asia/Kolkata",
  dateFormat: "DD/MM/YYYY",
  timeFormat: "12-hour",
  language: "English",
  financialYear: "April - March",
  platformName: "ManjalKaru Super Admin",
  supportEmail: "",
  supportPhone: "",
  maintenanceMode: false,
  emailNotifications: true,
  systemNotifications: true,
  showCompanyLogo: true,
  compactSidebar: false,
  defaultLandingPage: "Dashboard",
};

const sections = [
  { id: "company", label: "Company Profile", icon: Building2 },
  { id: "branding", label: "Branding", icon: Palette },
  { id: "regional", label: "Regional Settings", icon: Globe },
  { id: "contact", label: "Contact Information", icon: Phone },
  { id: "preferences", label: "Platform Preferences", icon: Settings },
];

function GeneralSettings() {
  const [settings, setSettings] = useState(defaultSettings);
  const [activeSection, setActiveSection] = useState("company");
  const [logoPreview, setLogoPreview] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [savedMessage, setSavedMessage] = useState("");
  const [error, setError] = useState("");

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;

    setSettings((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setSavedMessage("");
    setError("");
  };

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Logo image must be smaller than 5 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setLogoPreview(reader.result);
      setLogoFile(file);
      setSavedMessage("");
      setError("");
    };

    reader.onerror = () => {
      setError("Unable to read the selected logo.");
    };

    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    setLogoPreview("");
    setLogoFile(null);
    setSavedMessage("");
  };

  const saveSettings = (event) => {
    event.preventDefault();

    if (!settings.companyName.trim()) {
      setError("Company name is required.");
      setActiveSection("company");
      return;
    }

    if (!settings.platformName.trim()) {
      setError("Platform name is required.");
      setActiveSection("preferences");
      return;
    }

    if (
      settings.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email)
    ) {
      setError("Please enter a valid company email address.");
      setActiveSection("contact");
      return;
    }

    if (
      settings.supportEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.supportEmail)
    ) {
      setError("Please enter a valid support email address.");
      setActiveSection("contact");
      return;
    }

    setError("");
    setSavedMessage(
      logoFile
        ? "Settings updated in this session. Logo preview is ready."
        : "Settings updated in this session."
    );
  };

  const resetSettings = () => {
    const confirmed = window.confirm(
      "Reset all settings to the default values?"
    );

    if (!confirmed) return;

    setSettings(defaultSettings);
    setLogoPreview("");
    setLogoFile(null);
    setSavedMessage("Default settings restored in this session.");
    setError("");
    setActiveSection("company");
  };

  const renderCompanyProfile = () => (
    <div className="general-form-section">
      <div className="general-section-title">
        <div className="general-section-icon"><Building2 size={19} /></div>
        <div>
          <h3>Company Profile</h3>
          <p>Manage the official identity of your company.</p>
        </div>
      </div>

      <div className="general-form-grid">
        <label>
          Company Display Name <span>*</span>
          <input
            name="companyName"
            value={settings.companyName}
            onChange={updateField}
            placeholder="Enter company name"
            required
          />
        </label>

        <label>
          Legal / Registered Name
          <input
            name="legalName"
            value={settings.legalName}
            onChange={updateField}
            placeholder="Enter registered name"
          />
        </label>

        <label className="general-full-width">
          Company Tagline
          <input
            name="tagline"
            value={settings.tagline}
            onChange={updateField}
            placeholder="Enter company tagline"
          />
        </label>

        <label>
          Registration Number
          <input
            name="registrationNumber"
            value={settings.registrationNumber}
            onChange={updateField}
            placeholder="Enter registration number"
          />
        </label>

        <label>
          Company Website
          <input
            type="url"
            name="website"
            value={settings.website}
            onChange={updateField}
            placeholder="https://example.com"
          />
        </label>
      </div>
    </div>
  );

  const renderBranding = () => (
    <div className="general-form-section">
      <div className="general-section-title">
        <div className="general-section-icon"><Palette size={19} /></div>
        <div>
          <h3>Branding & Identity</h3>
          <p>Configure the logo and visual identity used across the platform.</p>
        </div>
      </div>

      <div className="general-branding-card">
        <div className="general-logo-preview">
          {logoPreview ? (
            <img src={logoPreview} alt="Company logo preview" />
          ) : (
            <div className="general-logo-placeholder">
              <ImageIcon size={30} />
              <span>Company Logo</span>
            </div>
          )}
        </div>

        <div className="general-logo-details">
          <strong>Company Logo</strong>
          <p>Upload your company logo in PNG, JPG, WEBP or SVG format. Maximum size: 5 MB.</p>

          <div className="general-logo-actions">
            <label className="general-upload-btn">
              <Upload size={15} /> Upload Logo
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                hidden
              />
            </label>

            {logoPreview && (
              <button type="button" className="general-remove-logo" onClick={removeLogo}>
                <X size={14} /> Remove
              </button>
            )}
          </div>
          {logoFile && <span className="general-file-name">{logoFile.name}</span>}
        </div>
      </div>

      <div className="general-form-grid general-branding-options">
        <label>
          Platform Display Name
          <input
            name="platformName"
            value={settings.platformName}
            onChange={updateField}
            placeholder="Enter platform name"
          />
        </label>

        <label>
          Company Tagline
          <input
            name="tagline"
            value={settings.tagline}
            onChange={updateField}
            placeholder="Enter tagline"
          />
        </label>
      </div>

      <div className="general-toggle-list">
        <div className="general-toggle-row">
          <div>
            <strong>Show Company Logo</strong>
            <span>Display the company logo in the platform interface.</span>
          </div>
          <label className="general-switch">
            <input
              type="checkbox"
              name="showCompanyLogo"
              checked={settings.showCompanyLogo}
              onChange={updateField}
            />
            <span />
          </label>
        </div>
      </div>
    </div>
  );

  const renderRegionalSettings = () => (
    <div className="general-form-section">
      <div className="general-section-title">
        <div className="general-section-icon"><Globe size={19} /></div>
        <div>
          <h3>Regional Settings</h3>
          <p>Set the default currency, timezone and regional formats.</p>
        </div>
      </div>

      <div className="general-form-grid">
        <label>
          Country
          <select name="country" value={settings.country} onChange={updateField}>
            <option>India</option>
            <option>United States</option>
            <option>United Kingdom</option>
            <option>Singapore</option>
            <option>United Arab Emirates</option>
          </select>
        </label>

        <label>
          State
          <input name="state" value={settings.state} onChange={updateField} />
        </label>

        <label>
          Currency
          <select name="currency" value={settings.currency} onChange={updateField}>
            <option value="INR">INR - Indian Rupee</option>
            <option value="USD">USD - US Dollar</option>
            <option value="GBP">GBP - British Pound</option>
            <option value="EUR">EUR - Euro</option>
            <option value="AED">AED - UAE Dirham</option>
          </select>
        </label>

        <label>
          Currency Symbol
          <input
            name="currencySymbol"
            value={settings.currencySymbol}
            onChange={updateField}
            placeholder="₹"
          />
        </label>

        <label>
          Timezone
          <select name="timezone" value={settings.timezone} onChange={updateField}>
            <option value="Asia/Kolkata">India Standard Time (IST)</option>
            <option value="Asia/Dubai">Gulf Standard Time</option>
            <option value="Europe/London">London</option>
            <option value="America/New_York">Eastern Time</option>
            <option value="UTC">UTC</option>
          </select>
        </label>

        <label>
          Date Format
          <select name="dateFormat" value={settings.dateFormat} onChange={updateField}>
            <option>DD/MM/YYYY</option>
            <option>MM/DD/YYYY</option>
            <option>YYYY-MM-DD</option>
          </select>
        </label>

        <label>
          Time Format
          <select name="timeFormat" value={settings.timeFormat} onChange={updateField}>
            <option value="12-hour">12-hour (AM / PM)</option>
            <option value="24-hour">24-hour</option>
          </select>
        </label>

        <label>
          Default Language
          <select name="language" value={settings.language} onChange={updateField}>
            <option>English</option>
            <option>Tamil</option>
            <option>Hindi</option>
          </select>
        </label>

        <label className="general-full-width">
          Financial Year
          <select name="financialYear" value={settings.financialYear} onChange={updateField}>
            <option>April - March</option>
            <option>January - December</option>
            <option>July - June</option>
          </select>
        </label>
      </div>
    </div>
  );

  const renderContactInformation = () => (
    <div className="general-form-section">
      <div className="general-section-title">
        <div className="general-section-icon"><Phone size={19} /></div>
        <div>
          <h3>Contact Information</h3>
          <p>Maintain official company and customer support contact details.</p>
        </div>
      </div>

      <div className="general-form-grid">
        <label>
          Company Email
          <input
            type="email"
            name="email"
            value={settings.email}
            onChange={updateField}
            placeholder="hello@company.com"
          />
        </label>

        <label>
          Primary Phone
          <input
            type="tel"
            name="phone"
            value={settings.phone}
            onChange={updateField}
            placeholder="+91 XXXXX XXXXX"
          />
        </label>

        <label>
          Alternate Phone
          <input
            type="tel"
            name="alternatePhone"
            value={settings.alternatePhone}
            onChange={updateField}
            placeholder="Enter alternate phone"
          />
        </label>

        <label>
          Support Email
          <input
            type="email"
            name="supportEmail"
            value={settings.supportEmail}
            onChange={updateField}
            placeholder="support@company.com"
          />
        </label>

        <label>
          Support Phone
          <input
            type="tel"
            name="supportPhone"
            value={settings.supportPhone}
            onChange={updateField}
            placeholder="Enter support phone"
          />
        </label>

        <label>
          City / Town
          <input
            name="city"
            value={settings.city}
            onChange={updateField}
            placeholder="Enter city"
          />
        </label>

        <label className="general-full-width">
          Office Address
          <textarea
            name="address"
            value={settings.address}
            onChange={updateField}
            rows="3"
            placeholder="Enter complete office address"
          />
        </label>

        <label>
          Postal Code
          <input
            name="postalCode"
            value={settings.postalCode}
            onChange={updateField}
            placeholder="Enter postal code"
          />
        </label>
      </div>
    </div>
  );

  const renderPreferences = () => (
    <div className="general-form-section">
      <div className="general-section-title">
        <div className="general-section-icon"><Settings size={19} /></div>
        <div>
          <h3>Platform Preferences</h3>
          <p>Configure general behaviour and default interface preferences.</p>
        </div>
      </div>

      <div className="general-form-grid">
        <label className="general-full-width">
          Default Landing Page
          <select
            name="defaultLandingPage"
            value={settings.defaultLandingPage}
            onChange={updateField}
          >
            <option>Dashboard</option>
            <option>Organizations</option>
            <option>Projects</option>
            <option>Clients</option>
            <option>Reports & Analytics</option>
          </select>
        </label>
      </div>

      <div className="general-toggle-list">
        <div className="general-toggle-row">
          <div>
            <strong>Maintenance Mode</strong>
            <span>Mark the platform as under maintenance. This demo toggle does not block access.</span>
          </div>
          <label className="general-switch">
            <input
              type="checkbox"
              name="maintenanceMode"
              checked={settings.maintenanceMode}
              onChange={updateField}
            />
            <span />
          </label>
        </div>

        <div className="general-toggle-row">
          <div>
            <strong>Email Notifications</strong>
            <span>Enable email notification preference for the platform.</span>
          </div>
          <label className="general-switch">
            <input
              type="checkbox"
              name="emailNotifications"
              checked={settings.emailNotifications}
              onChange={updateField}
            />
            <span />
          </label>
        </div>

        <div className="general-toggle-row">
          <div>
            <strong>System Notifications</strong>
            <span>Enable in-platform notification preference.</span>
          </div>
          <label className="general-switch">
            <input
              type="checkbox"
              name="systemNotifications"
              checked={settings.systemNotifications}
              onChange={updateField}
            />
            <span />
          </label>
        </div>

        <div className="general-toggle-row">
          <div>
            <strong>Compact Sidebar</strong>
            <span>Use a compact sidebar layout where supported.</span>
          </div>
          <label className="general-switch">
            <input
              type="checkbox"
              name="compactSidebar"
              checked={settings.compactSidebar}
              onChange={updateField}
            />
            <span />
          </label>
        </div>
      </div>
    </div>
  );

  const renderActiveSection = () => {
    switch (activeSection) {
      case "company": return renderCompanyProfile();
      case "branding": return renderBranding();
      case "regional": return renderRegionalSettings();
      case "contact": return renderContactInformation();
      case "preferences": return renderPreferences();
      default: return renderCompanyProfile();
    }
  };

  return (
    <div className="general-settings-page">
      <div className="general-heading">
        <div>
          <span className="general-eyebrow">SYSTEM CONFIGURATION</span>
          <h1>General Settings</h1>
          <p>Manage company identity, regional preferences and platform configuration.</p>
        </div>

        <button className="general-reset-btn" type="button" onClick={resetSettings}>
          <RotateCcw size={15} /> Reset Defaults
        </button>
      </div>

      <div className="general-settings-layout">
        <aside className="general-settings-sidebar">
          <div className="general-sidebar-heading">SETTINGS MENU</div>

          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <button
                key={section.id}
                type="button"
                className={`general-sidebar-item ${activeSection === section.id ? "active" : ""}`}
                onClick={() => {
                  setActiveSection(section.id);
                  setError("");
                  setSavedMessage("");
                }}
              >
                <Icon size={17} />
                <span>{section.label}</span>
              </button>
            );
          })}

          <div className="general-sidebar-note">
            <ShieldCheck size={17} />
            <span>Only authorised administrators should manage platform settings.</span>
          </div>
        </aside>

        <main className="general-settings-content">
          <form onSubmit={saveSettings}>
            {renderActiveSection()}

            {error && <div className="general-error">{error}</div>}

            {savedMessage && (
              <div className="general-success">
                <CheckCircle2 size={16} /> {savedMessage}
              </div>
            )}

            <div className="general-save-footer">
              <span>Changes are currently stored only in this page session.</span>
              <button type="submit" className="general-save-btn">
                <Save size={16} /> Save Settings
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}

export default GeneralSettings;
