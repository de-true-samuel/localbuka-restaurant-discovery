PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS restaurants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  short_description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  price_tier INTEGER NOT NULL CHECK (price_tier BETWEEN 1 AND 4),
  rating REAL NOT NULL DEFAULT 0.0 CHECK (rating >= 0.0 AND rating <= 5.0),
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  delivery_time_minutes INTEGER NOT NULL CHECK (delivery_time_minutes > 0),
  is_open_now INTEGER NOT NULL DEFAULT 1 CHECK (is_open_now IN (0, 1)),
  neighborhood TEXT NOT NULL,
  city TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS cuisines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS restaurant_cuisines (
  restaurant_id INTEGER NOT NULL,
  cuisine_id INTEGER NOT NULL,
  PRIMARY KEY (restaurant_id, cuisine_id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  FOREIGN KEY (cuisine_id) REFERENCES cuisines(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dietary_options (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS restaurant_dietary_options (
  restaurant_id INTEGER NOT NULL,
  dietary_option_id INTEGER NOT NULL,
  PRIMARY KEY (restaurant_id, dietary_option_id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  FOREIGN KEY (dietary_option_id) REFERENCES dietary_options(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  restaurant_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL CHECK (length(trim(comment)) > 0 AND length(comment) <= 1000),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes for filtering, sorting, and deterministic cursor tie-breaking
CREATE INDEX IF NOT EXISTS idx_restaurants_rating_id ON restaurants(rating DESC, id ASC);
CREATE INDEX IF NOT EXISTS idx_restaurants_delivery_id ON restaurants(delivery_time_minutes ASC, id ASC);
CREATE INDEX IF NOT EXISTS idx_restaurants_price_id ON restaurants(price_tier ASC, id ASC);
CREATE INDEX IF NOT EXISTS idx_restaurants_open_rating ON restaurants(is_open_now, rating DESC, id ASC);
CREATE INDEX IF NOT EXISTS idx_rc_cuisine_restaurant ON restaurant_cuisines(cuisine_id, restaurant_id);
CREATE INDEX IF NOT EXISTS idx_rdo_dietary_restaurant ON restaurant_dietary_options(dietary_option_id, restaurant_id);
CREATE INDEX IF NOT EXISTS idx_reviews_restaurant_created ON reviews(restaurant_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON reviews(user_id);
