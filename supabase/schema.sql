-- ============================================
-- DAMN SON WHERE'D YOU FIND THIS - DATABASE SCHEMA
-- ============================================
-- Run this in Supabase SQL Editor to set up the database

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- CORE ENTITIES
-- ============================================

-- Artists (normalized across all sources)
CREATE TABLE artists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Display info
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL, -- lowercase, no special chars

  -- External IDs for linking
  ra_id TEXT,
  songkick_id TEXT,
  bandsintown_id TEXT,
  spotify_id TEXT,
  soundcloud_url TEXT,
  bandcamp_url TEXT,

  -- Metadata
  image_url TEXT,
  genres TEXT[] DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(normalized_name)
);

CREATE INDEX idx_artists_normalized ON artists(normalized_name);
CREATE INDEX idx_artists_ra ON artists(ra_id) WHERE ra_id IS NOT NULL;

-- Venues (normalized across all sources)
CREATE TABLE venues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Display info
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,

  -- Location
  city TEXT,
  region TEXT, -- our region ID (bayarea, nyc, etc)
  address TEXT,
  lat DECIMAL(10, 7),
  lng DECIMAL(10, 7),

  -- External IDs
  ra_id TEXT,
  songkick_id TEXT,
  google_place_id TEXT,

  -- Metadata
  website TEXT,
  capacity INT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(normalized_name, region)
);

CREATE INDEX idx_venues_normalized ON venues(normalized_name);
CREATE INDEX idx_venues_region ON venues(region);

-- Hosts/Promoters/Collectives
CREATE TABLE hosts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,

  -- Location
  region TEXT,

  -- Links
  website TEXT,
  instagram TEXT,
  ra_url TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(normalized_name, region)
);

CREATE INDEX idx_hosts_region ON hosts(region);

-- ============================================
-- EVENTS (cached from sources)
-- ============================================

CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Source tracking
  source TEXT NOT NULL, -- 'ra', '19hz', 'songkick', 'bandsintown', 'edmtrain'
  source_id TEXT NOT NULL, -- ID from source system

  -- Event data
  title TEXT NOT NULL,
  normalized_title TEXT NOT NULL,

  -- Date/time
  event_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,

  -- Location
  venue_id UUID REFERENCES venues(id),
  venue_name TEXT, -- fallback if not matched
  region TEXT NOT NULL,

  -- Details
  price TEXT,
  age_restriction TEXT,
  description TEXT,
  flyer_url TEXT,
  event_url TEXT,

  -- Metadata
  attending_count INT,
  tags TEXT[] DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(source, source_id)
);

CREATE INDEX idx_events_date ON events(event_date);
CREATE INDEX idx_events_region ON events(region);
CREATE INDEX idx_events_venue ON events(venue_id);

-- Event <-> Artist many-to-many
CREATE TABLE event_artists (
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  artist_id UUID REFERENCES artists(id) ON DELETE CASCADE,

  -- Billing order (headliner = 1)
  billing_order INT DEFAULT 99,

  PRIMARY KEY (event_id, artist_id)
);

-- Event <-> Host many-to-many
CREATE TABLE event_hosts (
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  host_id UUID REFERENCES hosts(id) ON DELETE CASCADE,

  PRIMARY KEY (event_id, host_id)
);

-- ============================================
-- LINKS (outbound links for voting)
-- ============================================

CREATE TABLE links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- What this link is for
  entity_type TEXT NOT NULL, -- 'event', 'artist', 'venue', 'host'
  entity_id UUID NOT NULL,

  -- The link itself
  url TEXT NOT NULL,
  link_type TEXT NOT NULL, -- 'ticket', 'stream', 'social', 'website', 'venue'
  platform TEXT, -- 'ra', 'bandcamp', 'spotify', 'soundcloud', 'dice', 'eventbrite', etc
  label TEXT,

  -- Tracking
  source TEXT DEFAULT 'scraped', -- 'scraped', 'user_submitted', 'enriched'

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(entity_type, entity_id, url)
);

CREATE INDEX idx_links_entity ON links(entity_type, entity_id);
CREATE INDEX idx_links_platform ON links(platform);

-- ============================================
-- VOTING
-- ============================================

CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  link_id UUID REFERENCES links(id) ON DELETE CASCADE,
  voter_token TEXT NOT NULL, -- anonymous fingerprint hash

  -- Context at time of vote (for similarity scoring)
  region TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(link_id, voter_token)
);

CREATE INDEX idx_votes_link ON votes(link_id);
CREATE INDEX idx_votes_region ON votes(region);

-- Materialized view for vote counts (refresh periodically)
CREATE MATERIALIZED VIEW vote_counts AS
SELECT
  link_id,
  region,
  COUNT(*) as total_votes,
  COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days') as recent_votes,
  COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '30 days') as monthly_votes
FROM votes
GROUP BY link_id, region;

CREATE UNIQUE INDEX idx_vote_counts_pk ON vote_counts(link_id, region);

-- ============================================
-- USER PREFERENCES (optional accounts)
-- ============================================

CREATE TABLE user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Identity (anonymous or authenticated)
  voter_token TEXT UNIQUE, -- for anonymous users
  user_id UUID, -- for authenticated users (if we add auth later)

  -- Preferences
  region TEXT,
  favorite_tags TEXT[] DEFAULT '{}',
  favorite_artists UUID[] DEFAULT '{}',
  favorite_venues UUID[] DEFAULT '{}',
  favorite_hosts UUID[] DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_prefs_token ON user_preferences(voter_token);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Function to refresh vote counts (call via cron)
CREATE OR REPLACE FUNCTION refresh_vote_counts()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY vote_counts;
END;
$$ LANGUAGE plpgsql;

-- Function to get links with votes for an entity, sorted by relevance
CREATE OR REPLACE FUNCTION get_entity_links(
  p_entity_type TEXT,
  p_entity_id UUID,
  p_region TEXT,
  p_tags TEXT[] DEFAULT '{}',
  p_voter_token TEXT DEFAULT NULL
)
RETURNS TABLE (
  link_id UUID,
  url TEXT,
  link_type TEXT,
  platform TEXT,
  label TEXT,
  total_votes BIGINT,
  similar_votes BIGINT,
  user_voted BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    l.id as link_id,
    l.url,
    l.link_type,
    l.platform,
    l.label,
    COALESCE(vc.total_votes, 0) as total_votes,
    COALESCE(
      (SELECT COUNT(*) FROM votes v
       WHERE v.link_id = l.id
       AND v.region = p_region
       AND v.tags && p_tags),
      0
    ) as similar_votes,
    EXISTS(
      SELECT 1 FROM votes v
      WHERE v.link_id = l.id
      AND v.voter_token = p_voter_token
    ) as user_voted
  FROM links l
  LEFT JOIN vote_counts vc ON vc.link_id = l.id AND vc.region = p_region
  WHERE l.entity_type = p_entity_type AND l.entity_id = p_entity_id
  ORDER BY similar_votes DESC, total_votes DESC, RANDOM();
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE hosts ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE links ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

-- Public read access to all entities
CREATE POLICY "Public read artists" ON artists FOR SELECT USING (true);
CREATE POLICY "Public read venues" ON venues FOR SELECT USING (true);
CREATE POLICY "Public read hosts" ON hosts FOR SELECT USING (true);
CREATE POLICY "Public read events" ON events FOR SELECT USING (true);
CREATE POLICY "Public read links" ON links FOR SELECT USING (true);

-- Anyone can vote (rate limit at API level)
CREATE POLICY "Anyone can vote" ON votes FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read votes" ON votes FOR SELECT USING (true);

-- Users can manage their own preferences
CREATE POLICY "Users manage own prefs" ON user_preferences
  FOR ALL USING (voter_token = current_setting('app.voter_token', true));

-- ============================================
-- SEED DATA HELPERS
-- ============================================

-- Function to upsert an artist
CREATE OR REPLACE FUNCTION upsert_artist(
  p_name TEXT,
  p_ra_id TEXT DEFAULT NULL,
  p_songkick_id TEXT DEFAULT NULL,
  p_bandsintown_id TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_normalized TEXT;
  v_id UUID;
BEGIN
  v_normalized := lower(regexp_replace(p_name, '[^a-zA-Z0-9]', '', 'g'));

  INSERT INTO artists (name, normalized_name, ra_id, songkick_id, bandsintown_id)
  VALUES (p_name, v_normalized, p_ra_id, p_songkick_id, p_bandsintown_id)
  ON CONFLICT (normalized_name) DO UPDATE SET
    ra_id = COALESCE(artists.ra_id, EXCLUDED.ra_id),
    songkick_id = COALESCE(artists.songkick_id, EXCLUDED.songkick_id),
    bandsintown_id = COALESCE(artists.bandsintown_id, EXCLUDED.bandsintown_id),
    updated_at = NOW()
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$ LANGUAGE plpgsql;

-- Function to upsert a venue
CREATE OR REPLACE FUNCTION upsert_venue(
  p_name TEXT,
  p_region TEXT,
  p_city TEXT DEFAULT NULL,
  p_ra_id TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_normalized TEXT;
  v_id UUID;
BEGIN
  v_normalized := lower(regexp_replace(p_name, '[^a-zA-Z0-9]', '', 'g'));

  INSERT INTO venues (name, normalized_name, region, city, ra_id)
  VALUES (p_name, v_normalized, p_region, p_city, p_ra_id)
  ON CONFLICT (normalized_name, region) DO UPDATE SET
    city = COALESCE(venues.city, EXCLUDED.city),
    ra_id = COALESCE(venues.ra_id, EXCLUDED.ra_id),
    updated_at = NOW()
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$ LANGUAGE plpgsql;
