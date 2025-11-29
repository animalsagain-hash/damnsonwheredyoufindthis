import { useState } from 'react';
import { type Region, REGIONS } from '../types';
import './RegionPicker.css';

interface RegionPickerProps {
  onSelect: (region: Region) => void;
}

const REGION_GROUPS = [
  { name: 'West Coast', ids: ['bayarea', 'la', 'seattle', 'portland', 'lasvegas', 'phoenix', 'denver'] },
  { name: 'Texas', ids: ['texas'] },
  { name: 'Midwest', ids: ['chicago', 'detroit', 'iowa'] },
  { name: 'East Coast', ids: ['nyc', 'dc', 'philly', 'massachusetts'] },
  { name: 'Southeast', ids: ['atlanta', 'miami'] },
  { name: 'Canada', ids: ['toronto', 'vancouver'] },
];

// Approximate coordinates for each region (lat, lng)
const REGION_COORDS: Record<string, [number, number]> = {
  bayarea: [37.7749, -122.4194],
  la: [34.0522, -118.2437],
  seattle: [47.6062, -122.3321],
  portland: [45.5155, -122.6789],
  lasvegas: [36.1699, -115.1398],
  phoenix: [33.4484, -112.0740],
  denver: [39.7392, -104.9903],
  texas: [30.2672, -97.7431], // Austin as center
  chicago: [41.8781, -87.6298],
  detroit: [42.3314, -83.0458],
  iowa: [41.5868, -93.6250],
  nyc: [40.7128, -74.0060],
  dc: [38.9072, -77.0369],
  philly: [39.9526, -75.1652],
  massachusetts: [42.3601, -71.0589],
  atlanta: [33.7490, -84.3880],
  miami: [25.7617, -80.1918],
  toronto: [43.6532, -79.3832],
  vancouver: [49.2827, -123.1207],
};

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  // Haversine formula for distance between two points
  const R = 3959; // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function findNearestRegion(lat: number, lng: number): Region | null {
  let nearestRegion: Region | null = null;
  let minDistance = Infinity;

  for (const region of REGIONS) {
    const coords = REGION_COORDS[region.id];
    if (!coords) continue;

    const distance = getDistance(lat, lng, coords[0], coords[1]);
    if (distance < minDistance) {
      minDistance = distance;
      nearestRegion = region;
    }
  }

  return nearestRegion;
}

export function RegionPicker({ onSelect }: RegionPickerProps) {
  const [zipcode, setZipcode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleZipcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zipcode.trim()) return;

    setLoading(true);
    setError('');

    try {
      // Use free Zippopotam.us API to get coordinates from zipcode
      const response = await fetch(`https://api.zippopotam.us/us/${zipcode.trim()}`);

      if (!response.ok) {
        throw new Error('Invalid zipcode');
      }

      const data = await response.json();
      const lat = parseFloat(data.places[0].latitude);
      const lng = parseFloat(data.places[0].longitude);

      const nearestRegion = findNearestRegion(lat, lng);

      if (nearestRegion) {
        onSelect(nearestRegion);
      } else {
        setError('Could not find a nearby region');
      }
    } catch {
      setError('Invalid zipcode. Try again or pick a region below.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="region-picker-overlay">
      <div className="region-picker">
        <div className="region-picker-header">
          <h1 className="region-picker-logo">Damn Son Where'd You Find This</h1>
          <p className="region-picker-subtitle">Electronic music events near you</p>
        </div>

        <form className="zipcode-form" onSubmit={handleZipcodeSubmit}>
          <input
            type="text"
            className="zipcode-input"
            placeholder="Enter your zipcode"
            value={zipcode}
            onChange={(e) => setZipcode(e.target.value)}
            maxLength={5}
            pattern="[0-9]*"
          />
          <button type="submit" className="zipcode-button" disabled={loading}>
            {loading ? 'Finding...' : 'Find Events'}
          </button>
        </form>
        {error && <p className="zipcode-error">{error}</p>}

        <div className="divider">
          <span>or pick a region</span>
        </div>

        <div className="region-groups">
          {REGION_GROUPS.map((group) => (
            <div key={group.name} className="region-group">
              <h3 className="group-name">{group.name}</h3>
              <div className="group-regions">
                {group.ids.map((id) => {
                  const region = REGIONS.find((r) => r.id === id);
                  if (!region) return null;
                  return (
                    <button
                      key={region.id}
                      className="region-button"
                      onClick={() => onSelect(region)}
                    >
                      {region.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
