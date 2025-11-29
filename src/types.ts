export interface Event {
  id: string;
  date: string;
  time: string;
  dayOfWeek: string;
  title: string;
  venue: string;
  city: string;
  tags: string[];
  price: string;
  age: string;
  organizers: string;
  eventUrl: string;
  links: { label: string; url: string }[];
  rawDate: Date;
  source: 'ra' | '19hz' | 'edmtrain' | 'songkick' | 'bandsintown';
  attending?: number;
  flyer?: string;
  artists?: string[];
  // For deduplication
  normalizedVenue?: string;
  normalizedTitle?: string;
}

export interface Region {
  id: string;
  name: string;
  url19hz: string;
  raAreaId?: number; // RA GraphQL area ID
  edmtrainIds?: number[]; // Edmtrain location IDs (can have multiple per region)
  // For Songkick/Bandsintown - metro area IDs and lat/lng
  songkickMetroId?: number;
  lat?: number;
  lng?: number;
}

export const REGIONS: Region[] = [
  // West Coast
  { id: 'bayarea', name: 'SF Bay Area', url19hz: 'https://19hz.info/eventlisting_BayArea.php', raAreaId: 218, songkickMetroId: 26330, lat: 37.7749, lng: -122.4194 },
  { id: 'la', name: 'Los Angeles', url19hz: 'https://19hz.info/eventlisting_LosAngeles.php', raAreaId: 23, songkickMetroId: 17835, lat: 34.0522, lng: -118.2437 },
  { id: 'seattle', name: 'Seattle', url19hz: 'https://19hz.info/eventlisting_Seattle.php', raAreaId: 46, songkickMetroId: 2846, lat: 47.6062, lng: -122.3321 },
  { id: 'portland', name: 'Portland', url19hz: 'https://19hz.info/eventlisting_ORE.php', raAreaId: 125, songkickMetroId: 12283, lat: 45.5155, lng: -122.6789 },
  { id: 'lasvegas', name: 'Las Vegas', url19hz: 'https://19hz.info/eventlisting_LasVegas.php', raAreaId: 47, songkickMetroId: 8396, lat: 36.1699, lng: -115.1398 },
  { id: 'phoenix', name: 'Phoenix', url19hz: 'https://19hz.info/eventlisting_Phoenix.php', raAreaId: 102, songkickMetroId: 23068, lat: 33.4484, lng: -112.0740 },
  { id: 'denver', name: 'Denver', url19hz: 'https://19hz.info/eventlisting_Denver.php', raAreaId: 82, songkickMetroId: 5720, lat: 39.7392, lng: -104.9903 },

  // Texas
  { id: 'texas', name: 'Texas', url19hz: 'https://19hz.info/eventlisting_Texas.php', raAreaId: 63, songkickMetroId: 9179, lat: 29.7604, lng: -95.3698 }, // Houston coords

  // Midwest
  { id: 'chicago', name: 'Chicago', url19hz: 'https://19hz.info/eventlisting_CHI.php', raAreaId: 17, songkickMetroId: 9426, lat: 41.8781, lng: -87.6298 },
  { id: 'detroit', name: 'Detroit', url19hz: 'https://19hz.info/eventlisting_Detroit.php', raAreaId: 19, songkickMetroId: 12378, lat: 42.3314, lng: -83.0458 },
  { id: 'iowa', name: 'Iowa / Nebraska', url19hz: 'https://19hz.info/eventlisting_Iowa.php', raAreaId: 114, lat: 41.2565, lng: -95.9345 }, // Omaha coords

  // East Coast
  { id: 'nyc', name: 'New York', url19hz: '', raAreaId: 8, songkickMetroId: 7644, lat: 40.7128, lng: -74.0060 },
  { id: 'dc', name: 'Washington DC', url19hz: 'https://19hz.info/eventlisting_DC.php', raAreaId: 22, songkickMetroId: 1409, lat: 38.9072, lng: -77.0369 },
  { id: 'philly', name: 'Philadelphia', url19hz: 'https://19hz.info/eventlisting_PHL.php', raAreaId: 80, songkickMetroId: 5765, lat: 39.9526, lng: -75.1652 },
  { id: 'massachusetts', name: 'Massachusetts', url19hz: 'https://19hz.info/eventlisting_Massachusetts.php', raAreaId: 79, songkickMetroId: 1367, lat: 42.3601, lng: -71.0589 }, // Boston coords

  // Southeast
  { id: 'atlanta', name: 'Atlanta', url19hz: 'https://19hz.info/eventlisting_Atlanta.php', raAreaId: 64, songkickMetroId: 14358, lat: 33.7490, lng: -84.3880 },
  { id: 'miami', name: 'Miami', url19hz: 'https://19hz.info/eventlisting_Miami.php', raAreaId: 38, songkickMetroId: 12495, lat: 25.7617, lng: -80.1918 },

  // Canada
  { id: 'toronto', name: 'Toronto', url19hz: 'https://19hz.info/eventlisting_Toronto.php', raAreaId: 28, songkickMetroId: 27396, lat: 43.6532, lng: -79.3832 },
  { id: 'vancouver', name: 'Vancouver', url19hz: 'https://19hz.info/eventlisting_BC.php', raAreaId: 39, songkickMetroId: 27398, lat: 49.2827, lng: -123.1207 },
];
