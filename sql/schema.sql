-- MANJALKARU SUPER ADMIN - MySQL tables
-- "npm run setup" runs this file for you. It never drops existing data.

-- Super admin login
CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT,
  username VARCHAR(60) NOT NULL,
  name VARCHAR(150) NOT NULL,
  role VARCHAR(60) NOT NULL DEFAULT 'Super Admin',
  password_hash VARCHAR(255) NOT NULL,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until BIGINT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) NOT NULL,
  user_id INT NOT NULL,
  expires_at BIGINT NOT NULL,
  created_ms BIGINT NOT NULL,
  PRIMARY KEY (token_hash),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Organizations
CREATE TABLE IF NOT EXISTS organizations (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL DEFAULT '',
  contact_person VARCHAR(150) NOT NULL DEFAULT '',
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  website VARCHAR(255) NOT NULL DEFAULT '',
  address TEXT,
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Clients
CREATE TABLE IF NOT EXISTS clients (
  id INT NOT NULL AUTO_INCREMENT,
  company_name VARCHAR(150) NOT NULL DEFAULT '',
  organization VARCHAR(150) NOT NULL DEFAULT '',
  contact_person VARCHAR(150) NOT NULL DEFAULT '',
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  website VARCHAR(255) NOT NULL DEFAULT '',
  product VARCHAR(150) NOT NULL DEFAULT '',
  address TEXT,
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clients_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Products
CREATE TABLE IF NOT EXISTS products (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL DEFAULT '',
  code VARCHAR(60) NOT NULL DEFAULT '',
  category VARCHAR(40) NOT NULL DEFAULT 'Web Application',
  version VARCHAR(30) NOT NULL DEFAULT '',
  billing_type VARCHAR(40) NOT NULL DEFAULT '',
  price DECIMAL(14,2) NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'In Development',
  description TEXT,
  features TEXT,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Projects
CREATE TABLE IF NOT EXISTS projects (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL DEFAULT '',
  project_id VARCHAR(60) NOT NULL DEFAULT '',
  category VARCHAR(40) NOT NULL DEFAULT 'Web Application',
  organization VARCHAR(150) NOT NULL DEFAULT '',
  manager VARCHAR(150) NOT NULL DEFAULT '',
  start_date DATE NULL,
  due_date DATE NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'Planning',
  progress INT NOT NULL DEFAULT 0,
  technologies VARCHAR(500) NOT NULL DEFAULT '',
  description TEXT,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_projects_project_id (project_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sales
CREATE TABLE IF NOT EXISTS sales (
  id INT NOT NULL AUTO_INCREMENT,
  client VARCHAR(150) NOT NULL DEFAULT '',
  product VARCHAR(150) NOT NULL DEFAULT '',
  sale_date DATE NOT NULL,
  amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  discount DECIMAL(14,2) NOT NULL DEFAULT 0,
  payment_status VARCHAR(40) NOT NULL DEFAULT 'Pending',
  sale_status VARCHAR(40) NOT NULL DEFAULT 'Draft',
  payment_method VARCHAR(40) NOT NULL DEFAULT 'Bank Transfer',
  notes TEXT,
  net_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Leads
CREATE TABLE IF NOT EXISTS leads (
  id INT NOT NULL AUTO_INCREMENT,
  company VARCHAR(150) NOT NULL DEFAULT '',
  contact_person VARCHAR(150) NOT NULL DEFAULT '',
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  location VARCHAR(150) NOT NULL DEFAULT '',
  source VARCHAR(60) NOT NULL DEFAULT '',
  product VARCHAR(150) NOT NULL DEFAULT '',
  estimated_value DECIMAL(14,2) NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'New',
  follow_up_date DATE NULL,
  notes TEXT,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_leads_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Contracts
CREATE TABLE IF NOT EXISTS contracts (
  id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL DEFAULT '',
  client VARCHAR(150) NOT NULL DEFAULT '',
  contract_type VARCHAR(40) NOT NULL DEFAULT 'Software License',
  contract_value DECIMAL(14,2) NOT NULL DEFAULT 0,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  renewal_date DATE NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'Draft',
  document_reference VARCHAR(255) NOT NULL DEFAULT '',
  notes TEXT,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Plans & Pricing
CREATE TABLE IF NOT EXISTS plans (
  id INT NOT NULL AUTO_INCREMENT,
  plan_code VARCHAR(60) NOT NULL DEFAULT '',
  name VARCHAR(150) NOT NULL DEFAULT '',
  product VARCHAR(150) NOT NULL DEFAULT '',
  description TEXT,
  billing_cycle VARCHAR(40) NOT NULL DEFAULT 'Monthly',
  price DECIMAL(14,2) NOT NULL DEFAULT 0,
  setup_fee DECIMAL(14,2) NOT NULL DEFAULT 0,
  trial_days INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  popular TINYINT(1) NOT NULL DEFAULT 0,
  features TEXT,
  limit_users VARCHAR(60) NOT NULL DEFAULT '',
  limit_transactions VARCHAR(60) NOT NULL DEFAULT '',
  limit_storage VARCHAR(60) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_plans_plan_code (plan_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id INT NOT NULL AUTO_INCREMENT,
  subscription_id VARCHAR(60) NOT NULL DEFAULT '',
  client VARCHAR(150) NOT NULL DEFAULT '',
  product VARCHAR(150) NOT NULL DEFAULT '',
  plan_name VARCHAR(100) NOT NULL DEFAULT '',
  billing_cycle VARCHAR(40) NOT NULL DEFAULT 'Monthly',
  amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  renewal_date DATE NULL,
  payment_status VARCHAR(40) NOT NULL DEFAULT 'Pending',
  status VARCHAR(40) NOT NULL DEFAULT 'Trial',
  notes TEXT,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_subscriptions_subscription_id (subscription_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- License Management
CREATE TABLE IF NOT EXISTS licenses (
  id INT NOT NULL AUTO_INCREMENT,
  license_key VARCHAR(100) NOT NULL DEFAULT '',
  client VARCHAR(150) NOT NULL DEFAULT '',
  product VARCHAR(150) NOT NULL DEFAULT '',
  plan_name VARCHAR(100) NOT NULL DEFAULT '',
  license_type VARCHAR(40) NOT NULL DEFAULT 'Subscription',
  start_date DATE NOT NULL,
  expiry_date DATE NULL,
  activation_limit INT NOT NULL DEFAULT 0,
  activated_devices INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  notes TEXT,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_licenses_license_key (license_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Payments & Invoices
CREATE TABLE IF NOT EXISTS invoices (
  id INT NOT NULL AUTO_INCREMENT,
  invoice_no VARCHAR(60) NOT NULL DEFAULT '',
  client VARCHAR(150) NOT NULL DEFAULT '',
  product VARCHAR(150) NOT NULL DEFAULT '',
  invoice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  subtotal DECIMAL(14,2) NOT NULL DEFAULT 0,
  discount DECIMAL(14,2) NOT NULL DEFAULT 0,
  tax_rate DECIMAL(5,2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  payment_method VARCHAR(40) NOT NULL DEFAULT '',
  payment_reference VARCHAR(150) NOT NULL DEFAULT '',
  status VARCHAR(40) NOT NULL DEFAULT 'Pending',
  notes TEXT,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_invoices_invoice_no (invoice_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS invoice_payments (
  id INT NOT NULL AUTO_INCREMENT,
  invoice_id INT NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  method VARCHAR(40) NOT NULL,
  reference VARCHAR(150) NOT NULL DEFAULT '',
  payment_date DATE NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_invoice_payments_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Employees
CREATE TABLE IF NOT EXISTS employees (
  id INT NOT NULL AUTO_INCREMENT,
  employee_id VARCHAR(60) NOT NULL DEFAULT '',
  name VARCHAR(150) NOT NULL DEFAULT '',
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  department VARCHAR(100) NOT NULL DEFAULT '',
  designation VARCHAR(100) NOT NULL DEFAULT '',
  employment_type VARCHAR(40) NOT NULL DEFAULT 'Full Time',
  joining_date DATE NOT NULL,
  salary DECIMAL(14,2) NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  address TEXT,
  notes TEXT,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_employees_employee_id (employee_id),
  UNIQUE KEY uq_employees_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Departments
CREATE TABLE IF NOT EXISTS departments (
  id INT NOT NULL AUTO_INCREMENT,
  code VARCHAR(60) NOT NULL DEFAULT '',
  name VARCHAR(100) NOT NULL DEFAULT '',
  head VARCHAR(150) NOT NULL DEFAULT '',
  description TEXT,
  location VARCHAR(150) NOT NULL DEFAULT '',
  budget DECIMAL(14,2) NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  created_date DATE NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_departments_code (code),
  UNIQUE KEY uq_departments_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Support & Tickets
CREATE TABLE IF NOT EXISTS tickets (
  id INT NOT NULL AUTO_INCREMENT,
  subject VARCHAR(255) NOT NULL DEFAULT '',
  client VARCHAR(150) NOT NULL DEFAULT '',
  product VARCHAR(150) NOT NULL DEFAULT '',
  category VARCHAR(40) NOT NULL DEFAULT 'Technical Issue',
  priority VARCHAR(40) NOT NULL DEFAULT 'Medium',
  status VARCHAR(40) NOT NULL DEFAULT 'Open',
  assigned_to VARCHAR(150) NOT NULL DEFAULT '',
  created_date DATE NOT NULL,
  due_date DATE NULL,
  description TEXT,
  resolution TEXT,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ticket_comments (
  id INT NOT NULL AUTO_INCREMENT,
  ticket_id INT NOT NULL,
  author VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  comment_date DATE NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_ticket_comments_ticket FOREIGN KEY (ticket_id) REFERENCES tickets (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL DEFAULT '',
  message TEXT,
  category VARCHAR(40) NOT NULL DEFAULT 'Announcement',
  audience VARCHAR(40) NOT NULL DEFAULT 'All Employees',
  company VARCHAR(150) NOT NULL DEFAULT '',
  priority VARCHAR(40) NOT NULL DEFAULT 'Normal',
  status VARCHAR(40) NOT NULL DEFAULT 'Draft',
  created_date DATE NOT NULL,
  publish_date DATE NULL,
  expiry_date DATE NULL,
  created_by VARCHAR(150) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Roles & Permissions
CREATE TABLE IF NOT EXISTS roles (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(40) NOT NULL DEFAULT 'Custom',
  status VARCHAR(20) NOT NULL DEFAULT 'Active',
  is_protected TINYINT(1) NOT NULL DEFAULT 0,
  permissions TEXT NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Feature Control
CREATE TABLE IF NOT EXISTS features (
  id INT NOT NULL AUTO_INCREMENT,
  code VARCHAR(60) NOT NULL,
  name VARCHAR(150) NOT NULL,
  product VARCHAR(150) NOT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'General',
  description TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'Active',
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_features_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plan_features (
  id INT NOT NULL AUTO_INCREMENT,
  plan_name VARCHAR(60) NOT NULL,
  feature_id INT NOT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_plan_features (plan_name, feature_id),
  CONSTRAINT fk_plan_features_feature FOREIGN KEY (feature_id) REFERENCES features (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS client_access (
  id INT NOT NULL AUTO_INCREMENT,
  client VARCHAR(100) NOT NULL,
  product VARCHAR(80) NOT NULL,
  plan_name VARCHAR(60) NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_client_access (client, product)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS client_feature_overrides (
  client_access_id INT NOT NULL,
  feature_id INT NOT NULL,
  enabled TINYINT(1) NOT NULL,
  PRIMARY KEY (client_access_id, feature_id),
  CONSTRAINT fk_overrides_access FOREIGN KEY (client_access_id) REFERENCES client_access (id) ON DELETE CASCADE,
  CONSTRAINT fk_overrides_feature FOREIGN KEY (feature_id) REFERENCES features (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Activity Logs
CREATE TABLE IF NOT EXISTS activity_logs (
  id INT NOT NULL AUTO_INCREMENT,
  user_name VARCHAR(150) NOT NULL,
  role VARCHAR(60) NOT NULL,
  action VARCHAR(40) NOT NULL,
  module VARCHAR(80) NOT NULL,
  description TEXT,
  ip_address VARCHAR(64) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'Success',
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- General, Security and AI settings (one JSON row for each page)
CREATE TABLE IF NOT EXISTS app_settings (
  name VARCHAR(60) NOT NULL,
  settings TEXT NOT NULL,
  PRIMARY KEY (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS allowed_ips (
  id INT NOT NULL AUTO_INCREMENT,
  address VARCHAR(45) NOT NULL,
  label VARCHAR(150) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (id),
  UNIQUE KEY uq_allowed_ips_address (address)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Integrations
CREATE TABLE IF NOT EXISTS integrations (
  name VARCHAR(100) NOT NULL,
  config_encrypted TEXT NOT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS webhooks (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  event_name VARCHAR(80) NOT NULL,
  url VARCHAR(500) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS api_keys (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  key_prefix VARCHAR(30) NOT NULL,
  key_hash CHAR(64) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Active',
  created_date DATE NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- AI Assistant
CREATE TABLE IF NOT EXISTS ai_knowledge (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(200) NOT NULL,
  source_type VARCHAR(40) NOT NULL,
  source VARCHAR(150) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  updated_date DATE NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ai_rules (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(200) NOT NULL,
  trigger_event VARCHAR(80) NOT NULL,
  action_text VARCHAR(500) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Inactive',
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ai_usage (
  usage_date DATE NOT NULL,
  requests INT NOT NULL DEFAULT 0,
  tokens INT NOT NULL DEFAULT 0,
  PRIMARY KEY (usage_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
