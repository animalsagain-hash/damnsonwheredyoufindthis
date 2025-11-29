import { type Region, REGIONS } from '../types';
import './Header.css';

interface HeaderProps {
  region: Region;
  onRegionChange: (region: Region) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function Header({ region, onRegionChange, searchQuery, onSearchChange }: HeaderProps) {
  return (
    <header className="header">
      <div className="header-content">
        <div className="header-top">
          <div className="logo">
            <span className="logo-text">Damn Son Where'd You Find This</span>
          </div>
          <p className="tagline">Electronic music events near you</p>
        </div>

        <div className="header-controls">
          <div className="region-selector">
            {REGIONS.map((r) => (
              <button
                key={r.id}
                className={`region-btn ${r.id === region.id ? 'active' : ''}`}
                onClick={() => onRegionChange(r)}
              >
                {r.name}
              </button>
            ))}
          </div>

          <div className="search-container">
            <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              type="search"
              className="search-input"
              placeholder="Search events, venues, artists..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
