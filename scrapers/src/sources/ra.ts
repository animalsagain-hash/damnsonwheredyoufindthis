/**
 * Resident Advisor Scraper
 *
 * Fetches events from RA's GraphQL API.
 * Run: npm run scrape:ra
 */

import type { ScrapedEvent, ScrapeResult } from '../types.js';
import { REGIONS, type RegionConfig } from '../common/regions.js';

const RA_GRAPHQL_URL = 'https://ra.co/graphql';

const EVENT_QUERY = `
  query GET_EVENT_LISTINGS($filters: FilterInputDtoInput, $filterOptions: FilterOptionsInputDtoInput, $page: Int, $pageSize: Int) {
    eventListings(filters: $filters, filterOptions: $filterOptions, pageSize: $pageSize, page: $page) {
      data {
        id
        listingDate
        event {
          id
          date
          startTime
          endTime
          title
          contentUrl
          flyerFront
          attending
          venue {
            id
            name
            contentUrl
            address
          }
          artists {
            id
            name
          }
        }
      }
      totalResults
    }
  }
`;

async function scrapeRegion(region: RegionConfig): Promise<ScrapedEvent[]> {
  if (!region.raAreaId) {
    console.log(`  Skipping ${region.name} - no RA area ID`);
    return [];
  }

  console.log(`  Scraping ${region.name} (area ${region.raAreaId})...`);

  const today = new Date();
  const endDate = new Date();
  endDate.setDate(today.getDate() + 30);

  const formatDate = (d: Date) => d.toISOString().split('T')[0];

  const response = await fetch(RA_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      'Referer': 'https://ra.co/',
    },
    body: JSON.stringify({
      operationName: 'GET_EVENT_LISTINGS',
      variables: {
        filters: {
          areas: { eq: region.raAreaId },
          listingDate: {
            gte: formatDate(today),
            lte: formatDate(endDate),
          },
        },
        filterOptions: { genre: true },
        pageSize: 100,
        page: 1,
      },
      query: EVENT_QUERY,
    }),
  });

  if (!response.ok) {
    throw new Error(`RA fetch failed: ${response.status}`);
  }

  const data = await response.json();
  const listings = data?.data?.eventListings?.data || [];

  const events: ScrapedEvent[] = listings.map((listing: any) => {
    const event = listing.event;
    const startDate = new Date(event.startTime || event.date);
    const endDate = event.endTime ? new Date(event.endTime) : undefined;

    const formatTime = (d: Date) => {
      const hours = d.getHours();
      const mins = d.getMinutes();
      const ampm = hours >= 12 ? 'pm' : 'am';
      const h = hours % 12 || 12;
      return mins ? `${h}:${mins.toString().padStart(2, '0')}${ampm}` : `${h}${ampm}`;
    };

    return {
      sourceId: `ra-${event.id}`,
      source: 'ra' as const,
      sourceUrl: `https://ra.co${event.contentUrl}`,
      title: event.title,
      date: startDate,
      startTime: formatTime(startDate),
      endTime: endDate ? formatTime(endDate) : undefined,
      venueName: event.venue?.name || 'TBA',
      venueAddress: event.venue?.address,
      city: '', // RA doesn't include city in this query
      region: region.id,
      artists: event.artists?.map((a: any) => a.name) || [],
      tags: [],
      flyerUrl: event.flyerFront,
      scrapedAt: new Date(),
    };
  });

  console.log(`    Found ${events.length} events`);
  return events;
}

export async function scrapeRA(regionIds?: string[]): Promise<ScrapeResult[]> {
  console.log('Starting RA scraper...');

  const regionsToScrape = regionIds
    ? REGIONS.filter(r => regionIds.includes(r.id))
    : REGIONS;

  const results: ScrapeResult[] = [];

  for (const region of regionsToScrape) {
    try {
      const events = await scrapeRegion(region);
      results.push({
        source: 'ra',
        region: region.id,
        events,
        errors: [],
        scrapedAt: new Date(),
      });
    } catch (error) {
      console.error(`  Error scraping ${region.name}:`, error);
      results.push({
        source: 'ra',
        region: region.id,
        events: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        scrapedAt: new Date(),
      });
    }

    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  const totalEvents = results.reduce((sum, r) => sum + r.events.length, 0);
  console.log(`\nRA scrape complete: ${totalEvents} total events`);

  return results;
}

// Run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const regionArg = process.argv[2];
  const regionIds = regionArg ? regionArg.split(',') : undefined;

  scrapeRA(regionIds)
    .then(results => {
      console.log(JSON.stringify(results, null, 2));
    })
    .catch(console.error);
}
