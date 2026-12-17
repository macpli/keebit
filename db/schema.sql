-- Keebit PostgreSQL Schema (reconstructed for local containerized deployment)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Users table (compatible with Credentials + JWT and optional Auth.js adapter)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255),
  email VARCHAR(255) UNIQUE NOT NULL,
  "emailVerified" TIMESTAMPTZ,
  image TEXT,
  password TEXT,
  username VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Optional Auth.js tables retained for future OAuth/DB-session compatibility
CREATE TABLE IF NOT EXISTS accounts (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(255) NOT NULL,
  provider VARCHAR(255) NOT NULL,
  "providerAccountId" VARCHAR(255) NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at BIGINT,
  id_token TEXT,
  scope TEXT,
  session_state TEXT,
  token_type TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires TIMESTAMPTZ NOT NULL,
  "sessionToken" VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS verification_token (
  identifier TEXT NOT NULL,
  expires TIMESTAMPTZ NOT NULL,
  token TEXT NOT NULL,
  PRIMARY KEY (identifier, token)
);

-- User profile details
CREATE TABLE IF NOT EXISTS user_details (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  bio TEXT DEFAULT '',
  location VARCHAR(255) DEFAULT '',
  website VARCHAR(255) DEFAULT '',
  join_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  keyboard_preferences TEXT[] DEFAULT '{}',
  switch_preference VARCHAR(100) DEFAULT '',
  layout_preference VARCHAR(100) DEFAULT ''
);

-- Automatically provision user_details & fallback username for every new user
CREATE OR REPLACE FUNCTION ensure_user_details()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.username IS NULL OR NEW.username = '' THEN
    UPDATE users
    SET username = split_part(NEW.email, '@', 1)
    WHERE id = NEW.id;
  END IF;

  INSERT INTO user_details (user_id, join_date)
  VALUES (NEW.id, COALESCE(NEW.created_at, NOW()))
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ensure_user_details ON users;
CREATE TRIGGER trg_ensure_user_details
AFTER INSERT ON users
FOR EACH ROW
EXECUTE FUNCTION ensure_user_details();

-- Collections
CREATE TABLE IF NOT EXISTS collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  image TEXT,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Containers inside collections
CREATE TABLE IF NOT EXISTS containers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "collectionId" UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Item types (default system types have userId = NULL and is_default = true)
CREATE TABLE IF NOT EXISTS item_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" INTEGER REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_item_types_default_name
  ON item_types (name) WHERE is_default = TRUE;

-- Items inside collections (optionally inside a container)
CREATE TABLE IF NOT EXISTS items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "collectionId" UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  "containerId" UUID REFERENCES containers(id) ON DELETE SET NULL,
  "typeId" UUID NOT NULL REFERENCES item_types(id) ON DELETE RESTRICT,
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  quantity INTEGER NOT NULL DEFAULT 1,
  attributes JSONB DEFAULT '{}'::jsonb,
  image TEXT,
  additional_data JSONB DEFAULT '{}'::jsonb,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3D model material colors
CREATE TABLE IF NOT EXISTS model_colors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_name VARCHAR(255) NOT NULL,
  item_id UUID REFERENCES items(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  r SMALLINT NOT NULL CHECK (r BETWEEN 0 AND 255),
  g SMALLINT NOT NULL CHECK (g BETWEEN 0 AND 255),
  b SMALLINT NOT NULL CHECK (b BETWEEN 0 AND 255),
  material_index INTEGER NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (user_id, item_id, material_index)
);

-- Followers
CREATE TABLE IF NOT EXISTS followers (
  id SERIAL PRIMARY KEY,
  follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followed_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (follower_id, followed_id)
);

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_collections_user_id ON collections ("userId");
CREATE INDEX IF NOT EXISTS idx_collections_is_public ON collections (is_public);
CREATE INDEX IF NOT EXISTS idx_containers_collection_id ON containers ("collectionId");
CREATE INDEX IF NOT EXISTS idx_items_collection_id ON items ("collectionId");
CREATE INDEX IF NOT EXISTS idx_items_container_id ON items ("containerId");
CREATE INDEX IF NOT EXISTS idx_model_colors_user_item ON model_colors (user_id, item_id);
CREATE INDEX IF NOT EXISTS idx_followers_followed ON followers (followed_id);
CREATE INDEX IF NOT EXISTS idx_followers_follower ON followers (follower_id);
