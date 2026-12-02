CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(60) NOT NULL,
  role ENUM('member', 'admin') NOT NULL DEFAULT 'member',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY users_email_unique (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS listings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  source_key VARCHAR(60) NULL,
  owner_id BIGINT UNSIGNED NULL,
  name VARCHAR(70) NOT NULL,
  category VARCHAR(30) NOT NULL,
  location VARCHAR(80) NOT NULL,
  description VARCHAR(180) NOT NULL,
  price VARCHAR(80) NOT NULL DEFAULT 'Contact for pricing',
  rating VARCHAR(10) NOT NULL DEFAULT 'New',
  reviews INT UNSIGNED NOT NULL DEFAULT 0,
  image VARCHAR(500) NOT NULL DEFAULT '',
  person VARCHAR(100) NOT NULL,
  avatar VARCHAR(500) NOT NULL DEFAULT '',
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  phone VARCHAR(40) NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_by BIGINT UNSIGNED NULL,
  reviewed_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY listings_source_key_unique (source_key),
  KEY listings_status_submitted (status, submitted_at),
  KEY listings_category_location (category, location),
  CONSTRAINT listings_owner_fk FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT listings_reviewer_fk FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  session_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  expires INT UNSIGNED NOT NULL,
  data MEDIUMTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin,
  PRIMARY KEY (session_id),
  KEY sessions_expires_index (expires)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO listings
  (source_key, name, category, location, description, price, rating, reviews, image, person, avatar, verified, phone, status)
VALUES
  ('starter-brighttech', 'BrightTech Solutions', 'Technology', 'Lilongwe', 'Computer repairs, IT support, networking and practical technology solutions for homes and businesses.', 'From MK 15,000', '4.9', 28, 'https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=900&auto=format&fit=crop&q=85', 'Patrick Banda', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces', TRUE, '+265 991 000 001', 'approved'),
  ('starter-frame-focus', 'Frame & Focus Studio', 'Creative', 'Blantyre', 'Photography, visual storytelling and creative content for brands, events and special moments.', 'From MK 35,000', '4.8', 19, 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=900&auto=format&fit=crop&q=85', 'Thoko Phiri', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces', TRUE, '+265 991 000 002', 'approved'),
  ('starter-moyo-home-care', 'Moyo Home Care', 'Home', 'Lilongwe', 'Reliable plumbing, home maintenance and repair services with clear communication.', 'Request a quote', '4.7', 16, 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=900&auto=format&fit=crop&q=85', 'Chisomo Moyo', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop&crop=faces', FALSE, '+265 991 000 003', 'approved'),
  ('starter-growthpoint', 'GrowthPoint Advisory', 'Business', 'Mzuzu', 'Small-business support, digital marketing strategy and practical business planning.', 'From MK 50,000', '5.0', 12, 'https://images.unsplash.com/photo-1556761175-b413da4baf72?w=900&auto=format&fit=crop&q=85', 'Tapiwa Nkhoma', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces', TRUE, '+265 991 000 004', 'approved'),
  ('starter-pixelcraft', 'PixelCraft Design', 'Creative', 'Zomba', 'Brand identity, logo design, social media graphics and clean digital experiences.', 'From MK 20,000', '4.9', 31, 'https://images.unsplash.com/photo-1558655146-d09347e92766?w=900&auto=format&fit=crop&q=85', 'Lydia Zulu', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces', TRUE, '+265 991 000 005', 'approved'),
  ('starter-powerline', 'PowerLine Electrical', 'Home', 'Salima', 'Residential and commercial electrical installation, inspection and maintenance.', 'Request a quote', '4.8', 22, 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=900&auto=format&fit=crop&q=85', 'Peter Chirwa', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop&crop=faces', FALSE, '+265 991 000 006', 'approved');
