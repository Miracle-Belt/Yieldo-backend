CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  from_address TEXT,
  to_address TEXT,
  amount NUMERIC,
  tx_hash TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
