-- Drop existing tables (for re-runs)
DROP TABLE IF EXISTS notes CASCADE;
DROP TABLE IF EXISTS leads CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Drop function/trigger if exists
DROP FUNCTION IF EXISTS update_updated_at_column CASCADE;

-- =====================
-- USERS
-- =====================
CREATE TABLE users (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(100)  NOT NULL,
  email        VARCHAR(255)  UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role         VARCHAR(50)   DEFAULT 'salesperson',
  created_at   TIMESTAMPTZ   DEFAULT NOW()
);

-- =====================
-- LEADS
-- =====================
CREATE TABLE leads (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(255) NOT NULL,
  company      VARCHAR(255),
  email        VARCHAR(255),
  phone        VARCHAR(50),
  source       VARCHAR(100) CHECK (source IN ('Website','LinkedIn','Referral','Cold Email','Event','Other')),
  assigned_to  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status       VARCHAR(50)  DEFAULT 'New'
                CHECK (status IN ('New','Contacted','Qualified','Proposal Sent','Won','Lost')),
  deal_value   DECIMAL(12,2) DEFAULT 0,
  created_at   TIMESTAMPTZ  DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON leads
  FOR EACH ROW
  EXECUTE PROCEDURE update_updated_at_column();

-- =====================
-- NOTES
-- =====================
CREATE TABLE notes (
  id          SERIAL PRIMARY KEY,
  lead_id     INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
