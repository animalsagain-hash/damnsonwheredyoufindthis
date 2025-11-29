# Damnson Scrapers

Server-side event scrapers for damnsonwheredyoufindthis.com.

## Setup

```bash
cd scrapers
npm install
```

## Usage

```bash
# Scrape all sources, all regions
npm run scrape:all

# Scrape specific regions
npm run scrape:all bayarea,la,nyc

# Scrape individual sources
npm run scrape:19hz
npm run scrape:ra
npm run scrape:edmtrain  # Requires API key
```

## Sources

| Source | Method | Rate Limit | Notes |
|--------|--------|------------|-------|
| 19hz | HTML scrape | 1 req/sec | Main source for underground shows |
| RA | GraphQL | 2 req/sec | Good for club events |
| Edmtrain | REST API | Per API key | Requires registration |
| Dice | TBD | TBD | Future |

## Architecture

```
scrapers/
├── src/
│   ├── index.ts           # Main orchestrator
│   ├── types.ts           # Shared types
│   ├── common/
│   │   └── regions.ts     # Region config
│   └── sources/
│       ├── 19hz.ts        # 19hz scraper
│       ├── ra.ts          # RA scraper
│       └── edmtrain.ts    # Edmtrain scraper
└── package.json
```

## Output

Scrapers output `ScrapeResult` objects:

```typescript
{
  source: '19hz',
  region: 'bayarea',
  events: [...],
  errors: [],
  scrapedAt: Date
}
```

## Production

For production, these scrapers should:
1. Run on a schedule (every 6-12 hours)
2. Output to a database (Supabase/Postgres)
3. Deduplicate events across sources
4. Handle rate limiting gracefully

### Deployment Options
- GitHub Actions (free, cron-based)
- Railway/Render (cheap, persistent)
- Vercel Cron (free tier available)
