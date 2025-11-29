// Shared types for scrapers

export interface ScrapedEvent {
  // Identity
  sourceId: string;        // ID from original source
  source: 'ra' | '19hz' | 'edmtrain' | 'dice';
  sourceUrl: string;       // Link back to original

  // Event details
  title: string;
  date: Date;
  startTime?: string;
  endTime?: string;

  // Location
  venueName: string;
  venueAddress?: string;
  city: string;
  region: string;          // Our region ID (bayarea, la, etc.)

  // Details
  artists: string[];
  tags: string[];
  price?: string;
  ageRestriction?: string;
  description?: string;
  flyerUrl?: string;
  ticketUrl?: string;

  // Metadata
  scrapedAt: Date;
}

export interface ScrapedVenue {
  name: string;
  address?: string;
  city: string;
  region: string;
  lat?: number;
  lng?: number;
  source: string;
  sourceUrl?: string;
}

export interface ScrapedArtist {
  name: string;
  spotifyId?: string;
  soundcloudUrl?: string;
  bandcampUrl?: string;
}

export interface ScrapeResult {
  source: string;
  region: string;
  events: ScrapedEvent[];
  errors: string[];
  scrapedAt: Date;
}
