import { useMemo, useState } from 'react';
import type { Event } from '../types';
import './Filters.css';

interface FiltersProps {
  events: Event[];
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
  selectedCity: string;
  onCityChange: (city: string) => void;
  onSavePrefs: () => void;
  onClearPrefs: () => void;
  hasPrefs: boolean;
}

export function Filters({ events, selectedTags, onTagsChange, selectedCity, onCityChange, onSavePrefs, onClearPrefs, hasPrefs }: FiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { tags, cities } = useMemo(() => {
    const tagCounts: Record<string, number> = {};
    const cityCounts: Record<string, number> = {};

    events.forEach((event) => {
      event.tags.forEach((tag) => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
      if (event.city) {
        cityCounts[event.city] = (cityCounts[event.city] || 0) + 1;
      }
    });

    const sortedTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([tag, count]) => ({ tag, count }));

    const sortedCities = Object.entries(cityCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([city, count]) => ({ city, count }));

    return { tags: sortedTags, cities: sortedCities };
  }, [events]);

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      onTagsChange(selectedTags.filter((t) => t !== tag));
    } else {
      onTagsChange([...selectedTags, tag]);
    }
  };

  const activeFilterCount = (selectedCity ? 1 : 0) + selectedTags.length;

  return (
    <aside className={`filters ${isExpanded ? 'expanded' : ''}`}>
      {/* Mobile: Show active filters summary + toggle button */}
      <div className="filters-mobile-header">
        <button
          className="filters-toggle"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="4" y1="6" x2="20" y2="6"/>
            <line x1="4" y1="12" x2="20" y2="12"/>
            <line x1="4" y1="18" x2="20" y2="18"/>
            <circle cx="8" cy="6" r="2" fill="currentColor"/>
            <circle cx="16" cy="12" r="2" fill="currentColor"/>
            <circle cx="10" cy="18" r="2" fill="currentColor"/>
          </svg>
          Filters
          {activeFilterCount > 0 && (
            <span className="filter-badge">{activeFilterCount}</span>
          )}
          <svg className={`chevron ${isExpanded ? 'up' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6,9 12,15 18,9"/>
          </svg>
        </button>

        {/* Show active filters as removable chips on mobile */}
        {activeFilterCount > 0 && !isExpanded && (
          <div className="active-filters-chips">
            {selectedCity && (
              <button
                className="filter-chip"
                onClick={() => onCityChange('')}
              >
                {selectedCity}
                <svg className="chip-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            )}
            {selectedTags.map(tag => (
              <button
                key={tag}
                className="filter-chip"
                onClick={() => onTagsChange(selectedTags.filter(t => t !== tag))}
              >
                {tag}
                <svg className="chip-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filter content - always visible on desktop, collapsible on mobile */}
      <div className="filters-content">
        <div className="filter-section">
          <h3 className="filter-title">City</h3>
          <div className="filter-options">
            <button
              className={`filter-btn ${selectedCity === '' ? 'active' : ''}`}
              onClick={() => onCityChange('')}
            >
              All Cities
            </button>
            {cities.map(({ city, count }) => (
              <button
                key={city}
                className={`filter-btn ${selectedCity === city ? 'active' : ''}`}
                onClick={() => onCityChange(city)}
              >
                {city} <span className="count">{count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="filter-section">
          <h3 className="filter-title">
            Genres
            {selectedTags.length > 0 && (
              <button className="clear-btn" onClick={() => onTagsChange([])}>
                Clear
              </button>
            )}
          </h3>
          <div className="filter-options">
            {tags.map(({ tag, count }) => (
              <button
                key={tag}
                className={`filter-btn ${selectedTags.includes(tag) ? 'active' : ''}`}
                onClick={() => toggleTag(tag)}
              >
                {tag} <span className="count">{count}</span>
              </button>
            ))}
          </div>
        </div>

        {(selectedCity || selectedTags.length > 0 || hasPrefs) && (
          <div className="filter-section prefs-section">
            <h3 className="filter-title">Preferences</h3>
            <div className="prefs-actions">
              {(selectedCity || selectedTags.length > 0) && (
                <button className="prefs-btn save" onClick={onSavePrefs}>
                  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                    <polyline points="17,21 17,13 7,13 7,21"/>
                    <polyline points="7,3 7,8 15,8"/>
                  </svg>
                  Save Filters
                </button>
              )}
              {hasPrefs && (
                <button className="prefs-btn clear" onClick={onClearPrefs}>
                  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3,6 5,6 21,6"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                  </svg>
                  Clear Saved
                </button>
              )}
            </div>
            {hasPrefs && (
              <p className="prefs-note">Filters auto-apply on load</p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
