-- Users table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  stripe_customer_id VARCHAR(255),
  subscription_status VARCHAR(50) DEFAULT 'inactive',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User accounts (paper and real money)
CREATE TABLE IF NOT EXISTS user_accounts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_type VARCHAR(50) NOT NULL, -- 'paper' or 'real'
  alpaca_account_id VARCHAR(255),
  balance DECIMAL(15, 2) DEFAULT 100000,
  buying_power DECIMAL(15, 2) DEFAULT 100000,
  equity DECIMAL(15, 2) DEFAULT 100000,
  is_active BOOLEAN DEFAULT FALSE,
  strategy VARCHAR(50) DEFAULT 'conservative',
  cycle_speed INTEGER DEFAULT 45,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Trades log
CREATE TABLE IF NOT EXISTS trades (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
  ticker VARCHAR(10) NOT NULL,
  action VARCHAR(10) NOT NULL, -- 'BUY' or 'SELL'
  notional DECIMAL(15, 2),
  qty DECIMAL(15, 4),
  price DECIMAL(15, 2),
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'filled', 'rejected'
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  alpaca_order_id VARCHAR(255)
);

-- P&L tracking (daily snapshots)
CREATE TABLE IF NOT EXISTS pnl_tracking (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
  daily_pnl DECIMAL(15, 2),
  cumulative_pnl DECIMAL(15, 2),
  date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Subscription events (for webhooks)
CREATE TABLE IF NOT EXISTS subscription_events (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type VARCHAR(100),
  event_data JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_user_accounts_user_id ON user_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_trades_user_id ON trades(user_id);
CREATE INDEX IF NOT EXISTS idx_trades_account_id ON trades(account_id);
CREATE INDEX IF NOT EXISTS idx_pnl_user_id ON pnl_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_pnl_date ON pnl_tracking(date);
