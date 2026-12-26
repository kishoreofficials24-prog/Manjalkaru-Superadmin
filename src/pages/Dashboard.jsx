import React, { useMemo, useState } from "react";

import {
  LayoutDashboard,
  Building2,
  FolderKanban,
  Package,
  Users,
  ShoppingBag,
  CreditCard,
  SlidersHorizontal,
  ChartNoAxesCombined,
  Settings,
  Bell,
  Search,
  Menu,
  ChevronDown,
  Plus,
  ArrowUpRight,
  BriefcaseBusiness,
  LifeBuoy,
  X,
  Sparkles,
  Crown,
  UserRound,
  FileText,
  Receipt,
  KeyRound,
  ShieldCheck,
  Network,
  Plug,
  Bot,
  ClipboardList,
  Activity,
} from "lucide-react";

import logo from "../assets/manjalkaru-logo.webp";

import Organizations from "./Organizations";
import Projects from "./Projects";
import Products from "./Products";
import Clients from "./Clients";
import Sales from "./Sales";
import Leads from "./Leads";
import Contracts from "./Contracts";

import Subscriptions from "./Subscriptions";
import PlansPricing from "./PlansPricing";
import FeatureControl from "./FeatureControl";
import LicenseManagement from "./LicenseManagement";
import PaymentsInvoices from "./PaymentsInvoices";

import Employees from "./Employees";
import RolesPermissions from "./RolesPermissions";
import Departments from "./Departments";

import SupportTickets from "./SupportTickets";
import Notifications from "./Notifications";
import ReportsAnalytics from "./ReportsAnalytics";
import ActivityLogs from "./ActivityLogs";

import GeneralSettings from "./GeneralSettings";
import SecuritySettings from "./SecuritySettings";
import Integrations from "./Integrations";
import AIAssistantSettings from "./AIAssistantSettings";

import MKVoiceAssistant from "../components/ai/MKVoiceAssistant";

import "./Dashboard.css";

// SIDEBAR NAVIGATION
const navigation = [
  {
    title: "OVERVIEW",
    items: [{ name: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "BUSINESS MANAGEMENT",
    items: [
      { name: "Organizations", icon: Building2 },
      { name: "Projects", icon: FolderKanban },
      { name: "Products", icon: Package },
      { name: "Clients", icon: Users },
      { name: "Sales", icon: ShoppingBag },
      { name: "Leads & Enquiries", icon: UserRound },
      { name: "Contracts & Agreements", icon: FileText },
    ],
  },
  {
    title: "CONTROL CENTER",
    items: [
      { name: "Subscriptions", icon: CreditCard },
      { name: "Plans & Pricing", icon: Receipt },
      { name: "Feature Control", icon: SlidersHorizontal },
      { name: "License Management", icon: KeyRound },
      { name: "Payments & Invoices", icon: ClipboardList },
    ],
  },
  {
    title: "TEAM MANAGEMENT",
    items: [
      { name: "Employees", icon: BriefcaseBusiness },
      { name: "Roles & Permissions", icon: ShieldCheck },
      { name: "Departments", icon: Network },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      { name: "Support & Tickets", icon: LifeBuoy },
      { name: "Notifications", icon: Bell },
      { name: "Reports & Analytics", icon: ChartNoAxesCombined },
      { name: "Activity Logs", icon: Activity },
    ],
  },
  {
    title: "SYSTEM SETTINGS",
    items: [
      { name: "General Settings", icon: Settings },
      { name: "Security Settings", icon: ShieldCheck },
      { name: "Integrations", icon: Plug },
      { name: "AI Assistant Settings", icon: Bot },
    ],
  },
];

// QUICK ACTIONS
const quickActions = [
  { name: "Add Organization", icon: Building2, page: "Organizations" },
  { name: "Create Project", icon: FolderKanban, page: "Projects" },
  { name: "Add New Product", icon: Package, page: "Products" },
  { name: "Register Client", icon: Users, page: "Clients" },
];

// MODULE COMPONENTS
const pageComponents = {
  Organizations,
  Projects,
  Products,
  Clients,
  Sales,
  "Leads & Enquiries": Leads,
  "Contracts & Agreements": Contracts,
  Subscriptions,
  "Plans & Pricing": PlansPricing,
  "Feature Control": FeatureControl,
  "License Management": LicenseManagement,
  "Payments & Invoices": PaymentsInvoices,
  Employees,
  "Roles & Permissions": RolesPermissions,
  Departments,
  "Support & Tickets": SupportTickets,
  Notifications,
  "Reports & Analytics": ReportsAnalytics,
  "Activity Logs": ActivityLogs,
  "General Settings": GeneralSettings,
  "Security Settings": SecuritySettings,
  Integrations,
  "AI Assistant Settings": AIAssistantSettings,
};

export default function Dashboard({ onLogout }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");

  const navigateTo = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
    setGlobalSearch("");
  };

  const filteredNavigation = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();
    if (!query) return navigation;

    return navigation
      .map((section) => ({
        ...section,
        items: section.items.filter((item) =>
          item.name.toLowerCase().includes(query)
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [globalSearch]);

  const ActiveModule = pageComponents[activePage];

  return (
    <div className="dashboard-shell">
      {/* SIDEBAR */}
      <aside className={`dashboard-sidebar ${sidebarOpen ? "open" : ""}`}>
        {/* BRAND */}
        <div className="dashboard-brand">
          <img src={logo} alt="ManjalKaru Logo" />

          <button
            type="button"
            className="dashboard-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* NAVIGATION SEARCH */}
        <div className="dashboard-sidebar-search">
          <Search size={16} />
          <input
            type="text"
            placeholder="Find a module..."
            value={globalSearch}
            onChange={(event) => setGlobalSearch(event.target.value)}
          />
          {globalSearch && (
            <button
              type="button"
              onClick={() => setGlobalSearch("")}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* NAVIGATION */}
        <nav className="dashboard-navigation">
          {filteredNavigation.map((section) => (
            <div className="dashboard-nav-section" key={section.title}>
              <p>{section.title}</p>

              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    type="button"
                    key={item.name}
                    className={`dashboard-nav-item ${
                      activePage === item.name ? "selected" : ""
                    }`}
                    onClick={() => navigateTo(item.name)}
                  >
                    <Icon size={19} />
                    <span>{item.name}</span>
                  </button>
                );
              })}
            </div>
          ))}

          {filteredNavigation.length === 0 && (
            <div className="dashboard-nav-empty">
              <Search size={19} />
              <span>No matching module found.</span>
            </div>
          )}
        </nav>

        {/* SIDEBAR BOTTOM */}
        <div className="dashboard-sidebar-bottom">
          <div className="dashboard-profile">
            <div className="dashboard-avatar">MK</div>
            <div>
              <strong>Super Admin</strong>
              <span>Administrator</span>
            </div>
          </div>

          {onLogout && (
            <button
              type="button"
              className="dashboard-logout"
              onClick={onLogout}
            >
              Logout
            </button>
          )}
        </div>
      </aside>

      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <div
          className="dashboard-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-left">
            <button
              type="button"
              className="dashboard-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={22} />
            </button>

            <div className="dashboard-breadcrumb">
              ManjalKaru
              <span>/</span>
              <strong>{activePage}</strong>
            </div>
          </div>

          <div className="dashboard-topbar-right">
            <div className="dashboard-search">
              <Search size={18} />
              <input
                placeholder="Search modules..."
                value={globalSearch}
                onChange={(event) => setGlobalSearch(event.target.value)}
              />
            </div>

            <button
              type="button"
              className="dashboard-notification"
              onClick={() => navigateTo("Notifications")}
              aria-label="Notifications"
            >
              <Bell size={20} />
            </button>

            <div className="dashboard-top-profile">
              <div className="dashboard-avatar">MK</div>
              <div>
                <strong>Super Admin</strong>
                <span>Owner</span>
              </div>
              <ChevronDown size={16} />
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="dashboard-content">
          {activePage === "Dashboard" && (
            <>
              <div className="dashboard-welcome">
                <div>
                  <div className="dashboard-eyebrow">
                    <Sparkles size={15} />
                    MANJALKARU MASTER CONTROL
                  </div>

                  <h1>
                    Welcome to <span>ManjalKaru.</span>
                  </h1>

                  <p>Your complete business management platform.</p>
                </div>

                <button
                  type="button"
                  className="dashboard-primary-button"
                  onClick={() => navigateTo("Organizations")}
                >
                  <Plus size={19} />
                  Add Organization
                </button>
              </div>

              <div className="dashboard-intro">
                <div className="dashboard-intro-icon">
                  <Crown size={28} />
                </div>

                <div>
                  <h2>Your Master Control Center</h2>
                  <p>
                    Manage your company, build projects, create software products
                    and control all your client organizations from one place.
                  </p>
                </div>
              </div>

              <div className="dashboard-section-heading">
                <div>
                  <h2>Quick Access</h2>
                  <p>Choose what you want to manage</p>
                </div>
              </div>

              <div className="dashboard-quick-grid">
                {quickActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      type="button"
                      className="dashboard-quick-card"
                      key={action.name}
                      onClick={() => navigateTo(action.page)}
                    >
                      <div className="dashboard-quick-icon">
                        <Icon size={23} />
                      </div>
                      <strong>{action.name}</strong>
                      <span>
                        Open module
                        <ArrowUpRight size={15} />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="dashboard-section-heading">
                <div>
                  <h2>Platform Modules</h2>
                  <p>All your management modules in one place</p>
                </div>
              </div>

              <div className="dashboard-module-overview">
                {navigation
                  .filter((section) => section.title !== "OVERVIEW")
                  .map((section) => (
                    <div
                      className="dashboard-module-group"
                      key={section.title}
                    >
                      <strong>{section.title}</strong>
                      <div>
                        {section.items.map((item) => {
                          const Icon = item.icon;
                          return (
                            <button
                              type="button"
                              key={item.name}
                              onClick={() => navigateTo(item.name)}
                            >
                              <Icon size={16} />
                              {item.name}
                              <ArrowUpRight size={13} />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
              </div>

              <div className="dashboard-platform-note">
                <Sparkles size={20} />
                <div>
                  <strong>One Platform. Complete Control.</strong>
                  <p>
                    Your business operations and all software products will be
                    managed through this central platform.
                  </p>
                </div>
              </div>

              <footer className="dashboard-footer">
                © 2026 ManjalKaru Technologies. All rights reserved.
              </footer>
            </>
          )}

          {ActiveModule && (
            <div className="dashboard-connected-module">
              <ActiveModule />
            </div>
          )}
        </div>
      </main>

      <MKVoiceAssistant
        productName="ManjalKaru Super Admin"
        enabled={true}
        defaultLanguage="en"
      />
    </div>
  );
}
