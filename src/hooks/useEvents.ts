import { useState, useEffect } from 'react';
import type { Event, Region } from '../types';

const CORS_PROXY = 'https://corsproxy.io/?';

// Edmtrain API key - get yours at https://edmtrain.com/developer-api
const EDMTRAIN_API_KEY = ''; // Add your API key here

// Bandsintown App ID - register at https://artists.bandsintown.com/support/api-installation
const BANDSINTOWN_APP_ID = 'damnson_events';

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ============================================
// NORMALIZATION HELPERS (for deduplication)
// ============================================

function normalizeString(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .replace(/[^a-z0-9\s]/g, '') // Remove special chars
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeVenue(venue: string): string {
  let v = normalizeString(venue);
  // Remove common suffixes
  v = v.replace(/\b(the|club|bar|lounge|venue|theater|theatre|hall|room|ballroom)\b/g, '');
  v = v.replace(/\s+/g, ' ').trim();
  return v;
}

function normalizeTitle(title: string, artists: string[] = []): string {
  let t = normalizeString(title);
  // Remove common prefixes
  t = t.replace(/^(presents?|live|dj|feat\.?|featuring|with|at)\s+/i, '');
  // If title is empty but we have artists, use first artist
  if (!t && artists.length > 0) {
    t = normalizeString(artists[0]);
  }
  return t;
}

function getDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// ============================================
// DEDUPLICATION
// ============================================

// Source priority: prefer sources with more data
const SOURCE_PRIORITY: Record<Event['source'], number> = {
  'ra': 5,        // Best data (flyers, attending count)
  '19hz': 4,      // Good local data with tags
  'songkick': 3,  // Good coverage
  'bandsintown': 2, // Artist-focused
  'edmtrain': 1,  // Basic data
};

function deduplicateEvents(events: Event[]): Event[] {
  const seen = new Map<string, Event>();

  for (const event of events) {
    const dateKey = getDateKey(event.rawDate);
    const venueKey = event.normalizedVenue || normalizeVenue(event.venue);
    const titleKey = event.normalizedTitle || normalizeTitle(event.title, event.artists);

    // Create composite key: date + venue + partial title match
    // We use first 20 chars of normalized title to allow for slight variations
    const titlePrefix = titleKey.slice(0, 20);
    const key = `${dateKey}|${venueKey}|${titlePrefix}`;

    const existing = seen.get(key);

    if (!existing) {
      seen.set(key, { ...event, normalizedVenue: venueKey, normalizedTitle: titleKey });
    } else {
      // Merge: keep the one with higher source priority, but combine data
      const existingPriority = SOURCE_PRIORITY[existing.source];
      const newPriority = SOURCE_PRIORITY[event.source];

      if (newPriority > existingPriority) {
        // New source is better, but merge in data from existing
        seen.set(key, {
          ...event,
          normalizedVenue: venueKey,
          normalizedTitle: titleKey,
          // Merge fields that might be missing
          flyer: event.flyer || existing.flyer,
          attending: event.attending || existing.attending,
          price: event.price || existing.price,
          age: event.age || existing.age,
          tags: [...new Set([...event.tags, ...existing.tags])],
          artists: [...new Set([...(event.artists || []), ...(existing.artists || [])])],
          links: [...event.links, ...existing.links.filter(l => !event.links.some(el => el.url === l.url))],
        });
      } else {
        // Existing is better, but merge in data from new
        seen.set(key, {
          ...existing,
          flyer: existing.flyer || event.flyer,
          attending: existing.attending || event.attending,
          price: existing.price || event.price,
          age: existing.age || event.age,
          tags: [...new Set([...existing.tags, ...event.tags])],
          artists: [...new Set([...(existing.artists || []), ...(event.artists || [])])],
          links: [...existing.links, ...event.links.filter(l => !existing.links.some(el => el.url === l.url))],
        });
      }
    }
  }

  return Array.from(seen.values());
}

// ============================================
// 19HZ PARSER
// ============================================

function parse19hzEvents(html: string): Event[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const rows = doc.querySelectorAll('tbody tr');
  const events: Event[] = [];

  rows.forEach((row, index) => {
    const cells = row.querySelectorAll('td');
    if (cells.length < 6) return;

    const dateCell = cells[0]?.innerHTML || '';
    const titleCell = cells[1];
    const tagsCell = cells[2]?.textContent || '';
    const priceAgeCell = cells[3]?.textContent || '';
    const organizersCell = cells[4]?.textContent || '';
    const linksCell = cells[5];

    const dateMatch = dateCell.match(/(\w+):\s*(\w+\s+\d+)/);
    const timeMatch = dateCell.match(/\(([^)]+)\)/);
    const dayOfWeek = dateMatch?.[1] || '';
    const date = dateMatch?.[2] || '';
    const time = timeMatch?.[1] || '';

    const titleLink = titleCell?.querySelector('a');
    const title = titleLink?.textContent || '';
    const eventUrl = titleLink?.getAttribute('href') || '';
    const venueMatch = titleCell?.textContent?.match(/@\s*(.+)$/);
    const venueText = venueMatch?.[1] || '';
    const cityMatch = venueText.match(/\(([^)]+)\)$/);
    const city = cityMatch?.[1] || '';
    const venue = venueText.replace(/\s*\([^)]+\)$/, '').trim();

    const tags = tagsCell.split(',').map(t => t.trim()).filter(Boolean);
    const [price = '', age = ''] = priceAgeCell.split('|').map(s => s.trim());

    const links: { label: string; url: string }[] = [];
    linksCell?.querySelectorAll('a').forEach(link => {
      links.push({
        label: link.textContent || 'Link',
        url: link.getAttribute('href') || ''
      });
    });

    const shrinkDiv = cells[6]?.querySelector('.shrink');
    const rawDateStr = shrinkDiv?.textContent || '';
    const rawDate = rawDateStr ? new Date(rawDateStr) : new Date();

    if (title) {
      events.push({
        id: `19hz-${index}-${Date.now()}`,
        date,
        time,
        dayOfWeek,
        title,
        venue,
        city,
        tags,
        price,
        age,
        organizers: organizersCell.trim(),
        eventUrl,
        links,
        rawDate,
        source: '19hz',
      });
    }
  });

  return events;
}

// ============================================
// RESIDENT ADVISOR
// ============================================

async function fetchRAEvents(areaId: number): Promise<Event[]> {
  const today = new Date();
  const endDate = new Date();
  endDate.setDate(today.getDate() + 30);

  const formatDate = (d: Date) => d.toISOString().split('T')[0];

  const query = {
    operationName: 'GET_EVENT_LISTINGS',
    variables: {
      filters: {
        areas: { eq: areaId },
        listingDate: {
          gte: formatDate(today),
          lte: formatDate(endDate),
        },
      },
      filterOptions: { genre: true },
      pageSize: 100,
      page: 1,
    },
    query: `query GET_EVENT_LISTINGS($filters: FilterInputDtoInput, $filterOptions: FilterOptionsInputDtoInput, $page: Int, $pageSize: Int) {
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
            }
            artists {
              id
              name
            }
          }
        }
        totalResults
      }
    }`,
  };

  try {
    const response = await fetch(CORS_PROXY + encodeURIComponent('https://ra.co/graphql'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      },
      body: JSON.stringify(query),
    });

    if (!response.ok) throw new Error('RA fetch failed');

    const data = await response.json();
    const listings = data?.data?.eventListings?.data || [];

    return listings.map((listing: any, index: number) => {
      const event = listing.event;
      const startDate = new Date(event.startTime || event.date);
      const endDateObj = event.endTime ? new Date(event.endTime) : null;

      const formatTime = (d: Date) => {
        const hours = d.getHours();
        const mins = d.getMinutes();
        const ampm = hours >= 12 ? 'pm' : 'am';
        const h = hours % 12 || 12;
        return mins ? `${h}:${mins.toString().padStart(2, '0')}${ampm}` : `${h}${ampm}`;
      };

      let timeStr = formatTime(startDate);
      if (endDateObj) {
        timeStr += `-${formatTime(endDateObj)}`;
      }

      const artists = event.artists?.map((a: any) => a.name) || [];

      return {
        id: `ra-${event.id}-${index}`,
        date: `${monthNames[startDate.getMonth()]} ${startDate.getDate()}`,
        time: timeStr,
        dayOfWeek: dayNames[startDate.getDay()],
        title: event.title,
        venue: event.venue?.name || 'TBA',
        city: '',
        tags: [],
        price: '',
        age: '',
        organizers: '',
        eventUrl: `https://ra.co${event.contentUrl}`,
        links: event.venue?.contentUrl
          ? [{ label: 'Venue', url: `https://ra.co${event.venue.contentUrl}` }]
          : [],
        rawDate: startDate,
        source: 'ra' as const,
        attending: event.attending,
        flyer: event.flyerFront,
        artists,
      };
    });
  } catch (err) {
    console.error('RA fetch error:', err);
    return [];
  }
}

// ============================================
// EDMTRAIN
// ============================================

async function fetchEdmtrainEvents(locationIds: number[]): Promise<Event[]> {
  if (!EDMTRAIN_API_KEY || locationIds.length === 0) return [];

  try {
    const locationParam = locationIds.join(',');
    const url = `https://edmtrain.com/api/events?locationIds=${locationParam}&client=${EDMTRAIN_API_KEY}`;

    const response = await fetch(CORS_PROXY + encodeURIComponent(url));
    if (!response.ok) throw new Error('Edmtrain fetch failed');

    const data = await response.json();
    if (!data.success) throw new Error(data.message || 'Edmtrain API error');

    return (data.data || []).map((event: any, index: number) => {
      const eventDate = new Date(event.date);
      const artists = event.artistList?.map((a: any) => a.name) || [];

      let title = event.name || '';
      if (!title && artists.length > 0) {
        title = artists.join(', ');
      }

      return {
        id: `edmtrain-${event.id}-${index}`,
        date: `${monthNames[eventDate.getMonth()]} ${eventDate.getDate()}`,
        time: '',
        dayOfWeek: dayNames[eventDate.getDay()],
        title,
        venue: event.venue?.name || 'TBA',
        city: event.venue?.location || '',
        tags: event.festivalInd ? ['Festival'] : [],
        price: '',
        age: event.ages || '',
        organizers: '',
        eventUrl: event.link || `https://edmtrain.com/event/${event.id}`,
        links: [],
        rawDate: eventDate,
        source: 'edmtrain' as const,
        artists,
      };
    });
  } catch (err) {
    console.error('Edmtrain fetch error:', err);
    return [];
  }
}

// ============================================
// SONGKICK (using their API)
// ============================================

async function fetchSongkickEvents(metroId: number): Promise<Event[]> {
  if (!metroId) return [];

  try {
    // Songkick's public API endpoint for metro area events
    // Filter by electronic/dance music genre
    const url = `https://api.songkick.com/api/3.0/metro_areas/${metroId}/calendar.json?apikey=gvuENqYfqRCqjpXg`;

    const response = await fetch(CORS_PROXY + encodeURIComponent(url));
    if (!response.ok) throw new Error('Songkick fetch failed');

    const data = await response.json();
    const events = data?.resultsPage?.results?.event || [];

    // Filter for electronic music events
    const electronicKeywords = ['electronic', 'techno', 'house', 'edm', 'dj', 'dance', 'bass', 'dubstep', 'trance', 'ambient', 'drum and bass', 'dnb', 'rave'];

    return events
      .filter((event: any) => {
        // Check if any artist or event type suggests electronic music
        const eventType = (event.type || '').toLowerCase();
        const displayName = (event.displayName || '').toLowerCase();
        const artistNames = (event.performance || []).map((p: any) => (p.artist?.displayName || '').toLowerCase()).join(' ');
        const searchText = `${eventType} ${displayName} ${artistNames}`;

        // Include festivals and concerts that might be electronic
        return electronicKeywords.some(kw => searchText.includes(kw)) || eventType === 'festival';
      })
      .map((event: any, index: number) => {
        const eventDate = new Date(event.start?.date || event.start?.datetime);
        const venue = event.venue?.displayName || 'TBA';
        const city = event.venue?.metroArea?.displayName || event.location?.city || '';

        const artists = (event.performance || []).map((p: any) => p.artist?.displayName).filter(Boolean);
        const title = event.displayName || artists.join(', ') || 'Event';

        let time = '';
        if (event.start?.datetime) {
          const d = new Date(event.start.datetime);
          const hours = d.getHours();
          const mins = d.getMinutes();
          const ampm = hours >= 12 ? 'pm' : 'am';
          const h = hours % 12 || 12;
          time = mins ? `${h}:${mins.toString().padStart(2, '0')}${ampm}` : `${h}${ampm}`;
        }

        return {
          id: `songkick-${event.id}-${index}`,
          date: `${monthNames[eventDate.getMonth()]} ${eventDate.getDate()}`,
          time,
          dayOfWeek: dayNames[eventDate.getDay()],
          title,
          venue,
          city,
          tags: event.type === 'Festival' ? ['Festival'] : [],
          price: '',
          age: event.ageRestriction || '',
          organizers: '',
          eventUrl: event.uri || '',
          links: [],
          rawDate: eventDate,
          source: 'songkick' as const,
          artists,
        };
      });
  } catch (err) {
    console.error('Songkick fetch error:', err);
    return [];
  }
}

// ============================================
// BANDSINTOWN
// ============================================

async function fetchBandsintownEvents(lat: number, lng: number): Promise<Event[]> {
  if (!lat || !lng) return [];

  try {
    // Bandsintown events by location
    // Note: Their API primarily works artist-by-artist, but we can use location search
    const radius = 50; // miles
    const url = `https://rest.bandsintown.com/v4/events?app_id=${BANDSINTOWN_APP_ID}&location=geo:${lat},${lng}&radius=${radius}`;

    const response = await fetch(CORS_PROXY + encodeURIComponent(url));
    if (!response.ok) {
      // Bandsintown often returns 404 for no results
      if (response.status === 404) return [];
      throw new Error('Bandsintown fetch failed');
    }

    const events = await response.json();
    if (!Array.isArray(events)) return [];

    // Filter for electronic music
    const electronicKeywords = ['electronic', 'techno', 'house', 'edm', 'dj', 'dance', 'bass', 'dubstep', 'trance', 'ambient', 'drum and bass', 'dnb'];

    return events
      .filter((event: any) => {
        const artistName = (event.artist?.name || '').toLowerCase();
        const lineup = (event.lineup || []).join(' ').toLowerCase();
        const description = (event.description || '').toLowerCase();
        const searchText = `${artistName} ${lineup} ${description}`;

        return electronicKeywords.some(kw => searchText.includes(kw));
      })
      .map((event: any, index: number) => {
        const eventDate = new Date(event.datetime);
        const venue = event.venue?.name || 'TBA';
        const city = event.venue?.city || '';

        const artists = event.lineup || [event.artist?.name].filter(Boolean);
        const title = event.title || artists.join(', ') || 'Event';

        const hours = eventDate.getHours();
        const mins = eventDate.getMinutes();
        const ampm = hours >= 12 ? 'pm' : 'am';
        const h = hours % 12 || 12;
        const time = mins ? `${h}:${mins.toString().padStart(2, '0')}${ampm}` : `${h}${ampm}`;

        return {
          id: `bandsintown-${event.id}-${index}`,
          date: `${monthNames[eventDate.getMonth()]} ${eventDate.getDate()}`,
          time,
          dayOfWeek: dayNames[eventDate.getDay()],
          title,
          venue,
          city,
          tags: [],
          price: '',
          age: '',
          organizers: '',
          eventUrl: event.url || '',
          links: event.offers?.map((o: any) => ({ label: o.type || 'Tickets', url: o.url })) || [],
          rawDate: eventDate,
          source: 'bandsintown' as const,
          artists,
        };
      });
  } catch (err) {
    console.error('Bandsintown fetch error:', err);
    return [];
  }
}

// ============================================
// 19HZ FETCHER
// ============================================

async function fetch19hzEvents(url: string): Promise<Event[]> {
  if (!url) return [];

  try {
    const response = await fetch(CORS_PROXY + encodeURIComponent(url));
    if (!response.ok) throw new Error('19hz fetch failed');
    const html = await response.text();
    return parse19hzEvents(html);
  } catch (err) {
    console.error('19hz fetch error:', err);
    return [];
  }
}

// ============================================
// MAIN HOOK
// ============================================

export function useEvents(region: Region | null) {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!region) {
      setEvents([]);
      setLoading(false);
      return;
    }

    async function fetchAllEvents() {
      setLoading(true);
      setError(null);

      try {
        // Fetch from all sources in parallel
        const results = await Promise.allSettled([
          region!.url19hz ? fetch19hzEvents(region!.url19hz) : Promise.resolve([]),
          region!.raAreaId ? fetchRAEvents(region!.raAreaId) : Promise.resolve([]),
          region!.edmtrainIds ? fetchEdmtrainEvents(region!.edmtrainIds) : Promise.resolve([]),
          region!.songkickMetroId ? fetchSongkickEvents(region!.songkickMetroId) : Promise.resolve([]),
          region!.lat && region!.lng ? fetchBandsintownEvents(region!.lat, region!.lng) : Promise.resolve([]),
        ]);

        // Collect successful results
        const allEvents: Event[] = [];
        results.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            allEvents.push(...result.value);
          } else {
            const sources = ['19hz', 'RA', 'Edmtrain', 'Songkick', 'Bandsintown'];
            console.warn(`${sources[index]} fetch failed:`, result.reason);
          }
        });

        // Deduplicate and sort by date
        const deduped = deduplicateEvents(allEvents);
        deduped.sort((a, b) => a.rawDate.getTime() - b.rawDate.getTime());

        setEvents(deduped);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchAllEvents();
  }, [region?.id]);

  return { events, loading, error };
}
