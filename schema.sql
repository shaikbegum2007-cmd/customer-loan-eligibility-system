CREATE DATABASE IF NOT EXISTS loan_eligibility
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE loan_eligibility;

-- Flask-Migrate manages the normalized application schema.
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
  created_at DATETIME NOT NULL
);
CREATE TABLE IF NOT EXISTS revoked_tokens (
  jti VARCHAR(36) PRIMARY KEY,
  expires_at DATETIME NOT NULL,
  INDEX ix_revoked_tokens_expires_at (expires_at)
);
CREATE TABLE IF NOT EXISTS user_auth_state (
  user_id INT PRIMARY KEY,
  session_version INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_user_auth_state_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token_hash CHAR(64) PRIMARY KEY,
  user_id INT NOT NULL,
  created_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  INDEX ix_password_reset_tokens_user_id (user_id),
  INDEX ix_password_reset_tokens_expires_at (expires_at),
  CONSTRAINT fk_password_reset_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id INT PRIMARY KEY,
  email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  push_notifications BOOLEAN NOT NULL DEFAULT FALSE,
  important_updates BOOLEAN NOT NULL DEFAULT TRUE,
  account_security_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at DATETIME NOT NULL,
  CONSTRAINT fk_notification_preferences_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  mobile VARCHAR(20) NOT NULL,
  created_at DATETIME NOT NULL,
  CONSTRAINT fk_customers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  display_name VARCHAR(120) NOT NULL,
  CONSTRAINT fk_admins_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS loan_applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(16) NOT NULL UNIQUE,
  customer_id INT NOT NULL,
  date_of_birth DATE NOT NULL,
  gender VARCHAR(30) NOT NULL,
  address VARCHAR(500) NOT NULL,
  employment_type VARCHAR(40) NOT NULL,
  company_name VARCHAR(120) NOT NULL,
  work_experience_years DECIMAL(4,1) NOT NULL,
  loan_type VARCHAR(40) NOT NULL,
  requested_amount DECIMAL(12,2) NOT NULL,
  tenure_months INT NOT NULL,
  purpose VARCHAR(300) NOT NULL,
  status ENUM('Submitted', 'Under Review', 'Approved', 'Rejected') NOT NULL DEFAULT 'Submitted',
  admin_remarks VARCHAR(1000),
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  CONSTRAINT fk_applications_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS financial_details (
  id INT AUTO_INCREMENT PRIMARY KEY,
  application_id INT NOT NULL UNIQUE,
  monthly_income DECIMAL(12,2) NOT NULL,
  monthly_expenses DECIMAL(12,2) NOT NULL,
  existing_loan_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  existing_emi DECIMAL(12,2) NOT NULL DEFAULT 0,
  credit_score INT NOT NULL,
  CONSTRAINT fk_financial_application FOREIGN KEY (application_id) REFERENCES loan_applications(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS eligibility_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  application_id INT NOT NULL UNIQUE,
  eligible BOOLEAN NOT NULL,
  eligible_amount DECIMAL(12,2) NOT NULL,
  estimated_emi DECIMAL(12,2) NOT NULL,
  eligibility_percentage DECIMAL(5,2) NOT NULL,
  interest_rate DECIMAL(5,2) NOT NULL,
  reasons JSON NOT NULL,
  created_at DATETIME NOT NULL,
  CONSTRAINT fk_eligibility_application FOREIGN KEY (application_id) REFERENCES loan_applications(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS application_status_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  application_id INT NOT NULL,
  status VARCHAR(30) NOT NULL,
  remarks VARCHAR(1000),
  changed_by_user_id INT,
  created_at DATETIME NOT NULL,
  CONSTRAINT fk_history_application FOREIGN KEY (application_id) REFERENCES loan_applications(id) ON DELETE CASCADE,
  CONSTRAINT fk_history_user FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
);
