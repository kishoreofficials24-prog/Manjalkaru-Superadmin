// Module list and the five starting roles of the Roles & Permissions page.
const PERMISSION_TYPES = ["view", "create", "edit", "delete", "approve"];

const MODULES = [
  "Organizations", "Projects", "Products", "Clients", "Sales", "Leads & Enquiries", "Contracts & Agreements",
  "Subscriptions", "Plans & Pricing", "Feature Control", "License Management", "Payments & Invoices",
  "Employees", "Roles & Permissions", "Departments",
  "Support & Tickets", "Notifications", "Reports & Analytics", "Activity Logs",
  "General Settings", "Security Settings", "Integrations", "AI Assistant Settings",
];

const preset = (modules, types) =>
  Object.fromEntries(
    MODULES.map((module) => [
      module,
      Object.fromEntries(
        PERMISSION_TYPES.map((type) => [type, modules.includes(module) && types.includes(type)])
      ),
    ])
  );

const DEFAULT_ROLES = [
  ["Super Admin", "SUPER_ADMIN", "Complete access to all ManjalKaru platform modules and settings.", "System", 1,
    preset(MODULES, PERMISSION_TYPES)],
  ["Admin", "ADMIN", "Manage business operations, clients, employees and projects.", "Management", 1,
    preset(MODULES.filter((item) => !["Roles & Permissions", "Security Settings"].includes(item)), PERMISSION_TYPES)],
  ["Team Lead", "TEAM_LEAD", "Manage assigned team members, projects and team operations.", "Management", 0,
    preset(["Projects", "Employees", "Departments", "Support & Tickets", "Notifications", "Reports & Analytics"],
      ["view", "create", "edit", "approve"])],
  ["Developer", "DEVELOPER", "Access assigned development projects and technical tools.", "Technical", 0,
    preset(["Projects", "Products", "Notifications", "Support & Tickets"], ["view", "create", "edit"])],
  ["Viewer", "VIEWER", "Read-only access to approved business information.", "Custom", 0,
    preset(["Projects", "Products", "Clients", "Reports & Analytics", "Notifications"], ["view"])],
];

module.exports = { MODULES, PERMISSION_TYPES, DEFAULT_ROLES };
