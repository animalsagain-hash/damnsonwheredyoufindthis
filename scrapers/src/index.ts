/**
 * Main scraper orchestrator
 *
 * Run all scrapers and output combined results.
 * Usage: npm run scrape:all [regionIds]
 */

import { scrape19hz } from './sources/19hz.js';
import { scrapeRA } from './sources/ra.js';
import type { ScrapeResult } from './types.js';

interface CombinedResults {
  timestamp: Date;
  results: {
    '19hz': ScrapeResult[];
    'ra': ScrapeResult[];
  };
  summary: {
    totalEvents: number;
    bySource: Record<string, number>;
    byRegion: Record<string, number>;
    errors: string[];
  };
}

async function scrapeAll(regionIds?: string[]): Promise<CombinedResults> {
  console.log('='.repeat(50));
  console.log('DAMNSON Event Scraper');
  console.log('='.repeat(50));
  console.log(`Timestamp: ${new Date().toISOString()}`);
  if (regionIds) {
    console.log(`Regions: ${regionIds.join(', ')}`);
  }
  console.log('');

  // Run scrapers in parallel
  const [results19hz, resultsRA] = await Promise.all([
    scrape19hz(regionIds),
    scrapeRA(regionIds),
  ]);

  // Calculate summary
  const allResults = [...results19hz, ...resultsRA];
  const bySource: Record<string, number> = {};
  const byRegion: Record<string, number> = {};
  const errors: string[] = [];

  for (const result of allResults) {
    bySource[result.source] = (bySource[result.source] || 0) + result.events.length;
    byRegion[result.region] = (byRegion[result.region] || 0) + result.events.length;
    errors.push(...result.errors.map(e => `[${result.source}/${result.region}] ${e}`));
  }

  const totalEvents = Object.values(bySource).reduce((a, b) => a + b, 0);

  console.log('\n' + '='.repeat(50));
  console.log('SUMMARY');
  console.log('='.repeat(50));
  console.log(`Total events: ${totalEvents}`);
  console.log(`By source: ${JSON.stringify(bySource)}`);
  console.log(`Errors: ${errors.length}`);

  return {
    timestamp: new Date(),
    results: {
      '19hz': results19hz,
      'ra': resultsRA,
    },
    summary: {
      totalEvents,
      bySource,
      byRegion,
      errors,
    },
  };
}

// Run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const regionArg = process.argv[2];
  const regionIds = regionArg ? regionArg.split(',') : undefined;

  scrapeAll(regionIds)
    .then(results => {
      // Output just the summary to console, full data could go to file/DB
      console.log('\nFull results available in output.');
    })
    .catch(console.error);
}

export { scrapeAll };
