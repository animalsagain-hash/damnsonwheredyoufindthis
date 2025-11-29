# Infrastructure

> Start with Supabase. Monitor. Migrate if we blow up.

---

## Phase 1: Get Going (Now)

### Stack
- **Database**: Supabase (Postgres)
- **Auth**: Anonymous tokens (localStorage), no Supabase Auth needed yet
- **API**: Supabase client direct from frontend (RLS for security)
- **Hosting**: Vercel or Cloudflare Pages (free tier)
- **CORS Proxy**: corsproxy.io (current) → own worker later

### Why Supabase First
- Free tier: 500MB DB, 2GB bandwidth, unlimited API requests
- Instant setup, no backend code needed
- Built-in Postgres = easy to migrate later
- Real-time subscriptions if we want live vote counts

### Limits to Watch
| Resource | Free Tier | Warning Threshold |
|----------|-----------|-------------------|
| Database size | 500MB | 400MB |
| Bandwidth | 2GB/month | 1.5GB |
| API requests | Unlimited | N/A |
| Concurrent connections | 60 | 50 |

---

## Phase 2: Growing Pains (If/When)

### Trigger Signals
- [ ] Database > 400MB
- [ ] Bandwidth > 1.5GB/month
- [ ] P95 latency > 500ms
- [ ] Concurrent connections hitting limits
- [ ] Cost > $25/month on Supabase Pro

### Migration Options

#### Option A: Stay Postgres, Self-Host
- Move to Railway, Render, or Fly.io Postgres
- Keep same schema, just change connection string
- Add caching layer (Redis/Upstash) for vote counts

#### Option B: Edge-First (Cloudflare)
- Cloudflare Workers + D1 (SQLite at edge)
- Ultra-low latency globally
- Cheap at scale ($5/10M requests)
- Requires rewrite of DB queries (SQLite vs Postgres)

#### Option C: Hybrid
- Keep Supabase for writes (votes, links)
- Cloudflare KV for read cache (vote counts)
- Best of both: consistency + speed

**Recommendation**: Option C when we hit limits

---

## Monitoring Setup

### Supabase Dashboard (Built-in)
- Database size
- API requests
- Slow queries
- Connection count

### Add Simple Alerts
```typescript
// lib/monitoring.ts

const THRESHOLDS = {
  dbSizeMB: 400,
  monthlyBandwidthGB: 1.5,
  p95LatencyMs: 500,
};

// Call this from a daily cron (Vercel cron, GitHub Action, etc.)
export async function checkHealthAndAlert() {
  const stats = await getSupabaseStats();

  const alerts = [];

  if (stats.dbSizeMB > THRESHOLDS.dbSizeMB) {
    alerts.push(`DB size: ${stats.dbSizeMB}MB / 500MB`);
  }

  if (stats.bandwidthGB > THRESHOLDS.monthlyBandwidthGB) {
    alerts.push(`Bandwidth: ${stats.bandwidthGB}GB / 2GB`);
  }

  if (alerts.length > 0) {
    await sendAlert(alerts); // Email, Discord, Slack, etc.
  }
}
```

### Uptime Monitoring (Free)
- **Betterstack (formerly Better Uptime)** - Free tier, 5 monitors
- **UptimeRobot** - Free tier, 50 monitors
- Monitor: API health endpoint, homepage load

---

## Environment Setup

### Supabase Project
```bash
# .env.local (frontend)
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJxxxxx

# For admin/migrations only (never in frontend)
SUPABASE_SERVICE_KEY=eyJxxxxx
```

### Feature Flags for Migration
```typescript
// lib/config.ts

export const config = {
  // Flip these when migrating
  database: {
    provider: 'supabase' as 'supabase' | 'cloudflare' | 'self-hosted',
    useReadCache: false,  // Enable when we add Cloudflare KV
  },

  // CORS proxy
  corsProxy: {
    provider: 'corsproxy.io' as 'corsproxy.io' | 'own-worker',
    ownWorkerUrl: '', // Fill when we deploy own worker
  },
};
```

---

## Cost Projections

### Current (Phase 1)
| Service | Cost |
|---------|------|
| Supabase | $0 (free tier) |
| Vercel/Cloudflare Pages | $0 (free tier) |
| Domain | ~$12/year |
| **Total** | **~$1/month** |

### Growing (Phase 2)
| Service | Cost |
|---------|------|
| Supabase Pro | $25/month |
| Cloudflare KV (cache) | $5/month |
| Upstash Redis (optional) | $0-10/month |
| **Total** | **~$30-40/month** |

### Scale (Phase 3)
| Service | Cost |
|---------|------|
| Self-hosted Postgres (Fly.io) | $10-30/month |
| Cloudflare Workers | $5/month |
| Cloudflare KV | $5/month |
| **Total** | **~$20-40/month** |

---

## Migration Checklist

When it's time to scale:

- [ ] Export Supabase data (pg_dump)
- [ ] Set up new Postgres (Railway/Fly/Render)
- [ ] Update connection string
- [ ] Deploy Cloudflare Worker for CORS proxy
- [ ] Set up Cloudflare KV for vote count cache
- [ ] Update feature flags
- [ ] Test in staging
- [ ] Flip to production
- [ ] Monitor for 48 hours
- [ ] Decommission Supabase (or keep as backup)

---

## Day 1 Checklist

- [ ] Create Supabase project
- [ ] Run schema migrations
- [ ] Set up environment variables
- [ ] Deploy to Vercel/Cloudflare Pages
- [ ] Set up UptimeRobot monitor
- [ ] Test voting flow end-to-end
