CREATE TABLE IF NOT EXISTS sports (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  tamil_name VARCHAR(100),
  tagline TEXT,
  accent_hex VARCHAR(20) DEFAULT '#F5C724',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS courts (
  id SERIAL PRIMARY KEY,
  sport_id INT NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
  code VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  format_tag VARCHAR(60),
  surface_rating VARCHAR(120),
  lighting_lux VARCHAR(100),
  hourly_rate_inr INT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS turf_bookings (
  id SERIAL PRIMARY KEY,
  booking_ref VARCHAR(40) UNIQUE NOT NULL,
  court_id INT NOT NULL REFERENCES courts(id) ON DELETE RESTRICT,
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 60,
  player_name VARCHAR(120) NOT NULL,
  player_phone VARCHAR(30) NOT NULL,
  player_email VARCHAR(160) NOT NULL,
  match_notes TEXT,
  total_amount_inr INT NOT NULL,
  split_count INT DEFAULT 1,
  status VARCHAR(30) NOT NULL DEFAULT 'CONFIRMED',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teammate_requests (
  id SERIAL PRIMARY KEY,
  sport_id INT NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
  host_name VARCHAR(120) NOT NULL,
  contact_info VARCHAR(120) NOT NULL,
  match_date DATE NOT NULL,
  time_slot VARCHAR(40) NOT NULL,
  players_needed INT NOT NULL DEFAULT 1,
  skill_level VARCHAR(50) DEFAULT 'All Levels',
  notes TEXT,
  is_open BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'SUPER_ADMIN',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cms_sections (
  id SERIAL PRIMARY KEY,
  page_key VARCHAR(60) NOT NULL,
  section_key VARCHAR(80) NOT NULL,
  content_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by INT REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (page_key, section_key)
);

INSERT INTO sports (slug, name, tamil_name, tagline, accent_hex)
VALUES
  ('football', 'Football', 'ஃபுட்பால்', '5v5 & 7v7 floodlight turf pitches', '#34D399'),
  ('volleyball', 'Volleyball', 'வாலிபால்', '18m x 9m cushioned pro volleyball court', '#F5C724'),
  ('cricket', 'Cricket', 'கிரிக்கெட்', '22-yard enclosed box cricket turf', '#FBBF24')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO cms_sections (page_key, section_key, content_json)
VALUES (
  'turf',
  'hero',
  '{
    "headlineEn": "Football, Volleyball & Cricket",
    "headlineTa": "ஒரே இடத்தில் — Book & Play",
    "descriptionEn": "Play Football, Volleyball, and Cricket under bright floodlights in Tirunelveli.",
    "descriptionTa": "உங்க டீமுடன் எளிதாக ஸ்லாட் புக் செய்து, கட்டணத்தை பகிர்ந்து விளையாடுங்கள்.",
    "primaryCta": "Book Slots",
    "secondaryCta": "About the Turf",
    "rotationMs": 2800
  }'::jsonb
)
ON CONFLICT (page_key, section_key) DO NOTHING;