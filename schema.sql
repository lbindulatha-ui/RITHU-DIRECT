CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE,
  phone VARCHAR(15) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('farmer', 'buyer', 'admin')),
  status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended')),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS farmer_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
  district VARCHAR(120) NOT NULL,
  mandal VARCHAR(120) NOT NULL,
  village VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS buyer_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
  organization_name VARCHAR(180) NOT NULL,
  contact_person VARCHAR(150) NOT NULL,
  buyer_type VARCHAR(20) NOT NULL
    CHECK (buyer_type IN ('government', 'private')),
  address TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS crops (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  crop_name VARCHAR(150) NOT NULL,
  variety VARCHAR(150),
  quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
  unit VARCHAR(20) NOT NULL CHECK (unit IN ('kg', 'quintal', 'ton')),
  quality_grade VARCHAR(30) NOT NULL,
  expected_price NUMERIC(12,2) NOT NULL CHECK (expected_price > 0),
  harvest_season VARCHAR(50) NOT NULL,
  harvest_date DATE NOT NULL,
  village VARCHAR(120) NOT NULL,
  mandal VARCHAR(120) NOT NULL,
  district VARCHAR(120) NOT NULL,
  description TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'rejected')),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS crop_images (
  id SERIAL PRIMARY KEY,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS market_prices (
  id SERIAL PRIMARY KEY,
  crop_id INTEGER REFERENCES crops(id) ON DELETE SET NULL,
  crop_name VARCHAR(150) NOT NULL,
  district VARCHAR(120) NOT NULL,
  rate_type VARCHAR(20) NOT NULL
    CHECK (rate_type IN ('government', 'private')),
  price_per_unit NUMERIC(12,2) NOT NULL CHECK (price_per_unit > 0),
  unit VARCHAR(20) NOT NULL CHECK (unit IN ('kg', 'quintal', 'ton')),
  price_date DATE NOT NULL,
  source VARCHAR(255) NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_by INTEGER REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS buyer_enquiries (
  id SERIAL PRIMARY KEY,
  buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE RESTRICT,
  quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
  unit VARCHAR(20) NOT NULL CHECK (unit IN ('kg', 'quintal', 'ton')),
  proposed_price NUMERIC(12,2) CHECK (proposed_price > 0),
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected', 'contacted', 'cancelled', 'completed')),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_logs (
  id SERIAL PRIMARY KEY,
  admin_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  action VARCHAR(100) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id INTEGER,
  details JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status);
CREATE INDEX IF NOT EXISTS idx_farmer_profiles_location ON farmer_profiles(district, mandal, village);
CREATE INDEX IF NOT EXISTS idx_crops_farmer_status ON crops(farmer_id, status);
CREATE INDEX IF NOT EXISTS idx_crops_market_filters ON crops(crop_name, district, quality_grade, harvest_season);
CREATE INDEX IF NOT EXISTS idx_market_prices_crop_date ON market_prices(crop_name, price_date DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_buyer ON buyer_enquiries(buyer_id, status);
CREATE INDEX IF NOT EXISTS idx_enquiries_farmer ON buyer_enquiries(farmer_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);
