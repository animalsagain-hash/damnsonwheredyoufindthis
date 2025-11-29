# Damn Son Where'd You Find This - Roadmap

> Ad-free, always. Community-curated. Drive clicks to the scene.

---

## Core Principles

1. **No ads, ever** - not now, not later, not "just this one sponsor"
2. **No paid placement** - links earn position through community votes
3. **User preferences are sacred** - your region + genres shape everything
4. **Democratic curation** - anonymous upvotes, no gaming, no algorithms
5. **Click equity** - every click benefits the artist/venue/scene, not us

---

## Architecture

### The Preference Model
```
User (anonymous, localStorage + optional sync)
├── region (bayarea, nyc, berlin...)
├── tags[] (techno, house, dnb, ambient...)
├── cities[] (within region)
├── artists[] (favorites - get highlighted)
├── venues[] (favorites - get highlighted)
└── token (anonymous fingerprint for voting)
```

### The Voting Model
```
Vote
├── link_id
├── region
├── tags[] (voter's preferences at time of vote)
└── voter_token

Link ordering = votes from users with similar preferences
New links = randomized until votes come in
```

### The Feed
```
Your Preferences → Filtered Events → Community-Ranked Links
                                     (from users like you)
```

---

## NOW - Current Sprint

### Backend Foundation
We need a backend for voting. Keep it minimal:
- [ ] Supabase or Cloudflare Workers + KV
- [ ] API: POST /vote, GET /votes?region=X&tags=Y
- [ ] Anonymous voter tokens (fingerprint-based)
- [ ] Link storage (url, type, platform, event_id)

### Preference System v2
- [ ] Expand preferences: artists, venues (not just city+tags)
- [ ] Preference-based event highlighting ("artist you follow!")
- [ ] Onboarding flow: pick region → pick genres → go

### Upvote UI
- [ ] Upvote button on each outbound link
- [ ] Vote count display (or just sort order, no numbers?)
- [ ] "Thanks for voting" micro-interaction

---

## NEXT - Backlog

### Data Quality
- [ ] Dedupe events across sources (RA + 19hz same event)
- [ ] Genre/tag normalization (techno vs Techno vs TECHNO)
- [ ] Artist name normalization (for matching across sources)
- [ ] Add more sources: Songkick, Bandsintown, Dice

### Discovery Features
- [ ] "My Feed" - events matching all your preferences
- [ ] Artist alerts ("X is playing near you")
- [ ] New venue alerts
- [ ] Cross-region: touring artists you follow

### Link Enrichment
- [ ] Auto-fetch artist links (Bandcamp, Spotify, Soundcloud, RA)
- [ ] Venue links (Google Maps, website)
- [ ] User-submitted links (with moderation?)

### UI/UX
- [ ] Mobile responsive
- [ ] Dark mode
- [ ] Calendar view
- [ ] Map view

---

## LATER - North Star Features

### Community Charts
> "Top 10 on [Platform] for [Genre] in [Region]"

Community-curated charts with no algorithmic BS:
- Top 10 Bandcamp artists in Bay Area Techno
- Top 10 Spotify artists in NYC House
- Top 10 Soundcloud artists in LA Bass
- Aggregated from upvotes over time
- Weekly/monthly snapshots

### Platform Integration
- Spotify: "Artists in your library playing near you"
- Bandcamp: Friday release highlights from local artists
- Soundcloud: Local DJ mixes

### Social (maybe)
- Friends going (opt-in, privacy-first)
- Share curated lists
- Promoter/collective profiles

---

## Technical Decisions

### Backend Stack (decided: yes, we need one)
Options:
1. **Supabase** - Postgres + auth + realtime, free tier generous
2. **Cloudflare Workers + D1/KV** - Edge, fast, cheap
3. **Simple Express + SQLite** - Self-hosted, full control

Recommendation: Start with **Supabase** - fastest to MVP, can migrate later

### User Identity
- **Anonymous first** - localStorage token, no signup required
- **Optional accounts** - for sync across devices, email alerts
- **No tracking** - we don't sell data, we don't want data

### Voting Integrity
- One vote per token per link
- Token = hash of browser fingerprint (imperfect but good enough)
- No downvotes (positive-only culture)
- Votes weighted by preference similarity (later optimization)

---

## Open Questions

1. Show vote counts or just sort by them?
2. How to handle vote spam/abuse? (probably not a problem at small scale)
3. Calendar export format? (ical, google calendar link)
4. PWA or native app later?
