# Database Schema

## Tables

### links
Outbound links attached to events.

```sql
CREATE TABLE links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- What event this link belongs to
  event_source TEXT NOT NULL,        -- 'ra', '19hz', 'edmtrain'
  event_source_id TEXT NOT NULL,     -- ID from source system

  -- The link itself
  url TEXT NOT NULL,
  type TEXT NOT NULL,                -- 'ticket', 'artist', 'venue', 'stream', 'social'
  platform TEXT,                     -- 'ra', 'bandcamp', 'spotify', 'dice', 'eventbrite', etc.
  label TEXT,                        -- Display text

  -- Metadata
  artist_name TEXT,                  -- If type='artist', who is this?
  venue_name TEXT,                   -- If type='venue', which venue?

  -- Tracking
  created_at TIMESTAMPTZ DEFAULT NOW(),
  source TEXT DEFAULT 'scraped',     -- 'scraped', 'user_submitted', 'enriched'

  UNIQUE(event_source, event_source_id, url)
);

CREATE INDEX idx_links_event ON links(event_source, event_source_id);
CREATE INDEX idx_links_platform ON links(platform);
CREATE INDEX idx_links_type ON links(type);
```

### votes
Anonymous upvotes on links, scoped by user preferences.

```sql
CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  link_id UUID REFERENCES links(id) ON DELETE CASCADE,
  voter_token TEXT NOT NULL,         -- Anonymous fingerprint hash

  -- Context at time of vote (for similarity scoring)
  region TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(link_id, voter_token)       -- One vote per user per link
);

CREATE INDEX idx_votes_link ON votes(link_id);
CREATE INDEX idx_votes_region ON votes(region);
CREATE INDEX idx_votes_region_tags ON votes(region, tags);
```

### vote_counts (materialized view or computed)
Pre-aggregated vote counts by context for fast queries.

```sql
CREATE MATERIALIZED VIEW vote_counts AS
SELECT
  link_id,
  region,
  COUNT(*) as total_votes,
  COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days') as recent_votes
FROM votes
GROUP BY link_id, region;

CREATE INDEX idx_vote_counts_lookup ON vote_counts(link_id, region);
```

---

## API Endpoints

### POST /api/vote
Cast an anonymous upvote.

```json
// Request
{
  "link_id": "uuid",
  "voter_token": "sha256-hash",
  "region": "bayarea",
  "tags": ["techno", "house"]
}

// Response
{ "success": true, "vote_count": 42 }

// Error (already voted)
{ "error": "already_voted" }
```

### GET /api/votes
Get vote counts for links, filtered by context.

```json
// Request
GET /api/votes?event_source=ra&event_source_id=123&region=bayarea

// Response
{
  "links": [
    { "link_id": "uuid", "url": "...", "votes": 42, "user_voted": true },
    { "link_id": "uuid", "url": "...", "votes": 17, "user_voted": false }
  ]
}
```

### POST /api/links
Submit a new link (user contribution).

```json
// Request
{
  "event_source": "ra",
  "event_source_id": "123",
  "url": "https://bandcamp.com/artist",
  "type": "artist",
  "platform": "bandcamp",
  "label": "Artist Name"
}

// Response
{ "link_id": "uuid" }
```

---

## Supabase Row Level Security

```sql
-- Anyone can read links and vote counts
CREATE POLICY "Links are public" ON links FOR SELECT USING (true);
CREATE POLICY "Vote counts are public" ON vote_counts FOR SELECT USING (true);

-- Anyone can insert votes (rate limited at API level)
CREATE POLICY "Anyone can vote" ON votes FOR INSERT WITH CHECK (true);

-- Users can only see their own votes (for "user_voted" flag)
CREATE POLICY "Users see own votes" ON votes FOR SELECT
  USING (voter_token = current_setting('app.voter_token', true));
```

---

## Frontend Token Generation

```typescript
// Generate anonymous but stable voter token
async function getVoterToken(): Promise<string> {
  // Check localStorage first
  const stored = localStorage.getItem('voter_token');
  if (stored) return stored;

  // Generate from fingerprint
  const fingerprint = await generateFingerprint();
  const token = await sha256(fingerprint + navigator.userAgent);

  localStorage.setItem('voter_token', token);
  return token;
}

// Simple fingerprint (not bulletproof, good enough)
function generateFingerprint(): string {
  return [
    navigator.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency,
  ].join('|');
}
```

---

## Query: Get Links Sorted by Votes for User Context

```sql
-- Get links for an event, sorted by votes from similar users
WITH user_context AS (
  SELECT
    'bayarea' as region,
    ARRAY['techno', 'house'] as tags
)
SELECT
  l.*,
  COALESCE(v.vote_count, 0) as votes,
  COALESCE(v.similar_votes, 0) as similar_votes,
  uv.id IS NOT NULL as user_voted
FROM links l
LEFT JOIN (
  SELECT
    link_id,
    COUNT(*) as vote_count,
    COUNT(*) FILTER (
      WHERE region = (SELECT region FROM user_context)
      AND tags && (SELECT tags FROM user_context)  -- Array overlap
    ) as similar_votes
  FROM votes
  GROUP BY link_id
) v ON v.link_id = l.id
LEFT JOIN votes uv ON uv.link_id = l.id AND uv.voter_token = $voter_token
WHERE l.event_source = $source AND l.event_source_id = $event_id
ORDER BY
  similar_votes DESC,  -- Prioritize votes from similar users
  votes DESC,          -- Then total votes
  RANDOM();            -- Randomize ties
```
