CREATE DATABASE IF NOT EXISTS techbridge_db;
USE techbridge_db;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(32) NOT NULL,
  country VARCHAR(80) NOT NULL,
  city VARCHAR(80),
  company_name VARCHAR(140),
  client_plan VARCHAR(40),
  company_verified BOOLEAN NOT NULL DEFAULT FALSE,
  plan_billing_cycle VARCHAR(20) DEFAULT 'MONTHLY',
  plan_expires_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  sub_subcategories_csv TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS consultants (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  name VARCHAR(120) NOT NULL,
  headline VARCHAR(255) NOT NULL,
  bio TEXT,
  avatar_url VARCHAR(255),
  primary_category VARCHAR(80) NOT NULL,
  subcategory VARCHAR(80) NOT NULL,
  sub_subcategory VARCHAR(100) NOT NULL,
  skills_csv TEXT,
  programming_languages_csv VARCHAR(255),
  languages_spoken_csv VARCHAR(255),
  location VARCHAR(120) NOT NULL,
  country VARCHAR(80) NOT NULL,
  working_hours VARCHAR(60),
  timezone VARCHAR(60),
  hourly_rate_usd INT NOT NULL,
  budget_bracket VARCHAR(32) NOT NULL,
  session_30_fee_usd INT NOT NULL,
  session_60_fee_usd INT NOT NULL,
  availability VARCHAR(40) NOT NULL,
  github_url VARCHAR(255),
  linkedin_url VARCHAR(255),
  tier VARCHAR(32) NOT NULL DEFAULT 'STANDARD',
  featured_addon BOOLEAN NOT NULL DEFAULT FALSE,
  completed_projects INT NOT NULL DEFAULT 0,
  plan_billing_cycle VARCHAR(20) DEFAULT 'MONTHLY',
  plan_expires_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projects (
  id VARCHAR(36) PRIMARY KEY,
  client_id VARCHAR(36) NOT NULL,
  client_name VARCHAR(120) NOT NULL,
  company_name VARCHAR(140) NOT NULL,
  client_plan VARCHAR(40) NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  subcategory VARCHAR(80) NOT NULL,
  sub_subcategory VARCHAR(100),
  required_skills_csv VARCHAR(255),
  budget_bracket VARCHAR(32) NOT NULL,
  preferred_language VARCHAR(80),
  preferred_location VARCHAR(80),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  payment_gateway VARCHAR(32),
  payment_ref VARCHAR(120),
  assigned_consultant_id VARCHAR(36),
  assigned_consultant_name VARCHAR(120),
  completion_status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS leads (
  id VARCHAR(36) PRIMARY KEY,
  source VARCHAR(32) NOT NULL,
  client_id VARCHAR(36) NOT NULL,
  client_name VARCHAR(120) NOT NULL,
  consultant_id VARCHAR(36) NOT NULL,
  consultant_name VARCHAR(120) NOT NULL,
  project_title VARCHAR(180) NOT NULL,
  summary TEXT,
  match_score INT NOT NULL,
  lead_fee_usd INT NOT NULL,
  unlocked BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(32) NOT NULL DEFAULT 'NEW',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(36) PRIMARY KEY,
  consultant_id VARCHAR(36) NOT NULL,
  consultant_name VARCHAR(120) NOT NULL,
  client_id VARCHAR(36) NOT NULL,
  client_name VARCHAR(120) NOT NULL,
  duration_minutes INT NOT NULL,
  scheduled_for VARCHAR(80) NOT NULL,
  topic VARCHAR(255) NOT NULL,
  amount_usd INT NOT NULL,
  currency VARCHAR(10) NOT NULL,
  charged_amount INT NOT NULL,
  gateway VARCHAR(32) NOT NULL,
  payment_ref VARCHAR(120) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'CONFIRMED',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id VARCHAR(36) PRIMARY KEY,
  consultant_id VARCHAR(36) NOT NULL,
  client_id VARCHAR(36) NOT NULL,
  sender_role VARCHAR(32) NOT NULL,
  sender_name VARCHAR(120) NOT NULL,
  text TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
  id VARCHAR(36) PRIMARY KEY,
  consultant_id VARCHAR(36) NOT NULL,
  client_id VARCHAR(36) NOT NULL,
  client_name VARCHAR(140) NOT NULL,
  rating INT NOT NULL,
  comment TEXT NOT NULL,
  verified_via VARCHAR(32) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS banners (
  id VARCHAR(36) PRIMARY KEY,
  slot VARCHAR(40) NOT NULL,
  title VARCHAR(180) NOT NULL,
  subtitle VARCHAR(255),
  cta_label VARCHAR(80) NOT NULL,
  target_url VARCHAR(255),
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS contact_inquiries (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL,
  subject VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
