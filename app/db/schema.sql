-- Customers table
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Accounts table
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  account_type TEXT NOT NULL,
  balance_ore INTEGER NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  from_account_id TEXT,
  to_account_id TEXT,
  amount_ore INTEGER NOT NULL,
  description TEXT,
  tx_type TEXT NOT NULL,
  payee_iban TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (from_account_id) REFERENCES accounts(id),
  FOREIGN KEY (to_account_id) REFERENCES accounts(id)
);

-- Payees table
CREATE TABLE IF NOT EXISTS payees (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  name TEXT NOT NULL,
  iban TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  UNIQUE(customer_id, iban)
);

-- Failed login attempts table
CREATE TABLE IF NOT EXISTS failed_login_attempts (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  attempt_count INTEGER DEFAULT 1,
  last_attempt_at TEXT DEFAULT CURRENT_TIMESTAMP,
  locked_until TEXT
);
