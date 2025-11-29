// Region configuration for all sources

export interface RegionConfig {
  id: string;
  name: string;
  // Source-specific identifiers
  url19hz?: string;
  raAreaId?: number;
  edmtrainIds?: number[];
  diceCity?: string;
}

export const REGIONS: RegionConfig[] = [
  // West Coast
  {
    id: 'bayarea',
    name: 'SF Bay Area',
    url19hz: 'https://19hz.info/eventlisting_BayArea.php',
    raAreaId: 218,
    diceCity: 'san-francisco',
  },
  {
    id: 'la',
    name: 'Los Angeles',
    url19hz: 'https://19hz.info/eventlisting_LosAngeles.php',
    raAreaId: 23,
    diceCity: 'los-angeles',
  },
  {
    id: 'seattle',
    name: 'Seattle',
    url19hz: 'https://19hz.info/eventlisting_Seattle.php',
    raAreaId: 46,
    diceCity: 'seattle',
  },
  {
    id: 'portland',
    name: 'Portland',
    url19hz: 'https://19hz.info/eventlisting_ORE.php',
    raAreaId: 125,
    diceCity: 'portland',
  },
  {
    id: 'lasvegas',
    name: 'Las Vegas',
    url19hz: 'https://19hz.info/eventlisting_LasVegas.php',
    raAreaId: 47,
    diceCity: 'las-vegas',
  },
  {
    id: 'phoenix',
    name: 'Phoenix',
    url19hz: 'https://19hz.info/eventlisting_Phoenix.php',
    raAreaId: 102,
  },
  {
    id: 'denver',
    name: 'Denver',
    url19hz: 'https://19hz.info/eventlisting_Denver.php',
    raAreaId: 82,
    diceCity: 'denver',
  },

  // Texas
  {
    id: 'texas',
    name: 'Texas',
    url19hz: 'https://19hz.info/eventlisting_Texas.php',
    raAreaId: 63, // Houston
    diceCity: 'austin',
  },

  // Midwest
  {
    id: 'chicago',
    name: 'Chicago',
    url19hz: 'https://19hz.info/eventlisting_CHI.php',
    raAreaId: 17,
    diceCity: 'chicago',
  },
  {
    id: 'detroit',
    name: 'Detroit',
    url19hz: 'https://19hz.info/eventlisting_Detroit.php',
    raAreaId: 19,
    diceCity: 'detroit',
  },
  {
    id: 'iowa',
    name: 'Iowa / Nebraska',
    url19hz: 'https://19hz.info/eventlisting_Iowa.php',
    raAreaId: 114,
  },

  // East Coast
  {
    id: 'nyc',
    name: 'New York',
    url19hz: '', // RA only
    raAreaId: 8,
    diceCity: 'new-york',
  },
  {
    id: 'dc',
    name: 'Washington DC',
    url19hz: 'https://19hz.info/eventlisting_DC.php',
    raAreaId: 22,
    diceCity: 'washington-dc',
  },
  {
    id: 'philly',
    name: 'Philadelphia',
    url19hz: 'https://19hz.info/eventlisting_PHL.php',
    raAreaId: 80,
    diceCity: 'philadelphia',
  },
  {
    id: 'massachusetts',
    name: 'Massachusetts',
    url19hz: 'https://19hz.info/eventlisting_Massachusetts.php',
    raAreaId: 79,
    diceCity: 'boston',
  },

  // Southeast
  {
    id: 'atlanta',
    name: 'Atlanta',
    url19hz: 'https://19hz.info/eventlisting_Atlanta.php',
    raAreaId: 64,
    diceCity: 'atlanta',
  },
  {
    id: 'miami',
    name: 'Miami',
    url19hz: 'https://19hz.info/eventlisting_Miami.php',
    raAreaId: 38,
    diceCity: 'miami',
  },

  // Canada
  {
    id: 'toronto',
    name: 'Toronto',
    url19hz: 'https://19hz.info/eventlisting_Toronto.php',
    raAreaId: 28,
    diceCity: 'toronto',
  },
  {
    id: 'vancouver',
    name: 'Vancouver',
    url19hz: 'https://19hz.info/eventlisting_BC.php',
    raAreaId: 39,
    diceCity: 'vancouver',
  },
];

export function getRegionById(id: string): RegionConfig | undefined {
  return REGIONS.find(r => r.id === id);
}
