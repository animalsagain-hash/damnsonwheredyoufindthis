/**
 * 19hz.info Scraper
 *
 * Scrapes event listings from 19hz.info HTML tables.
 * Run: npm run scrape:19hz
 */

import * as cheerio from 'cheerio';
import type { ScrapedEvent, ScrapeResult } from '../types.js';
import { REGIONS, type RegionConfig } from '../common/regions.js';

async function scrapeRegion(region: RegionConfig): Promise<ScrapedEvent[]> {
  if (!region.url19hz) {
    console.log(`  Skipping ${region.name} - no 19hz URL`);
    return [];
  }

  console.log(`  Scraping ${region.name}...`);

  const response = await fetch(region.url19hz);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${region.url19hz}: ${response.status}`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);
  const events: ScrapedEvent[] = [];

  $('tbody tr').each((index, row) => {
    const cells = $(row).find('td');
    if (cells.length < 6) return;

    // Parse date/time
    const dateCell = $(cells[0]).html() || '';
    const dateMatch = dateCell.match(/(\w+):\s*(\w+\s+\d+)/);
    const timeMatch = dateCell.match(/\(([^)]+)\)/);
    const dayOfWeek = dateMatch?.[1] || '';
    const dateStr = dateMatch?.[2] || '';
    const time = timeMatch?.[1] || '';

    // Parse title and venue
    const titleCell = cells[1];
    const titleLink = $(titleCell).find('a').first();
    const title = titleLink.text() || '';
    const eventUrl = titleLink.attr('href') || '';
    const venueMatch = $(titleCell).text().match(/@\s*(.+)$/);
    const venueText = venueMatch?.[1] || '';
    const cityMatch = venueText.match(/\(([^)]+)\)$/);
    const city = cityMatch?.[1] || '';
    const venueName = venueText.replace(/\s*\([^)]+\)$/, '').trim();

    // Parse tags
    const tagsText = $(cells[2]).text() || '';
    const tags = tagsText.split(',').map(t => t.trim()).filter(Boolean);

    // Parse price and age
    const priceAgeText = $(cells[3]).text() || '';
    const [price = '', ageRestriction = ''] = priceAgeText.split('|').map(s => s.trim());

    // Parse raw date for sorting
    const shrinkDiv = $(cells[6]).find('.shrink');
    const rawDateStr = shrinkDiv.text() || '';
    const eventDate = rawDateStr ? new Date(rawDateStr) : new Date();

    if (title) {
      events.push({
        sourceId: `19hz-${region.id}-${index}`,
        source: '19hz',
        sourceUrl: eventUrl,
        title,
        date: eventDate,
        startTime: time || undefined,
        venueName,
        city,
        region: region.id,
        artists: parseArtistsFromTitle(title),
        tags,
        price: price || undefined,
        ageRestriction: ageRestriction || undefined,
        scrapedAt: new Date(),
      });
    }
  });

  console.log(`    Found ${events.length} events`);
  return events;
}

function parseArtistsFromTitle(title: string): string[] {
  // Remove venue part if present
  let artistPart = title.split('@')[0].trim();
  artistPart = artistPart.split(' at ')[0].trim();

  // Remove common prefixes
  artistPart = artistPart.replace(/^(presents?|featuring|feat\.?|ft\.?|w\/|with)\s*/i, '');

  // Split by common separators
  const separators = /\s*[,&]\s*|\s+b2b\s+|\s+vs\.?\s+|\s+x\s+/i;
  const artists = artistPart.split(separators)
    .map(a => a.trim())
    .filter(a => a.length > 0 && a.length < 50);

  return artists;
}

export async function scrape19hz(regionIds?: string[]): Promise<ScrapeResult[]> {
  console.log('Starting 19hz scraper...');

  const regionsToScrape = regionIds
    ? REGIONS.filter(r => regionIds.includes(r.id))
    : REGIONS;

  const results: ScrapeResult[] = [];

  for (const region of regionsToScrape) {
    try {
      const events = await scrapeRegion(region);
      results.push({
        source: '19hz',
        region: region.id,
        events,
        errors: [],
        scrapedAt: new Date(),
      });
    } catch (error) {
      console.error(`  Error scraping ${region.name}:`, error);
      results.push({
        source: '19hz',
        region: region.id,
        events: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        scrapedAt: new Date(),
      });
    }

    // Be nice to the server
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  const totalEvents = results.reduce((sum, r) => sum + r.events.length, 0);
  console.log(`\n19hz scrape complete: ${totalEvents} total events`);

  return results;
}

// Run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const regionArg = process.argv[2];
  const regionIds = regionArg ? regionArg.split(',') : undefined;

  scrape19hz(regionIds)
    .then(results => {
      console.log(JSON.stringify(results, null, 2));
    })
    .catch(console.error);
}
