import { useState, useMemo, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { Filters } from './components/Filters';
import { EventList } from './components/EventList';
import { EventModal } from './components/EventModal';
import { RegionPicker } from './components/RegionPicker';
import { useEvents } from './hooks/useEvents';
import { type Region, type Event, REGIONS } from './types';
import './App.css';

const STORAGE_KEY = '19hz-region';
const PREFS_KEY = '19hz-preferences';

interface Preferences {
  city: string;
  tags: string[];
}

function getStoredRegion(): Region | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    const region = REGIONS.find((r) => r.id === stored);
    if (region) return region;
  }
  return null;
}

function getStoredPreferences(regionId: string): Preferences | null {
  try {
    const stored = localStorage.getItem(`${PREFS_KEY}-${regionId}`);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Invalid JSON, ignore
  }
  return null;
}

function App() {
  const [region, setRegion] = useState<Region | null>(getStoredRegion);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [hasPrefs, setHasPrefs] = useState(false);

  const { events, loading, error } = useEvents(region);

  // Load saved preferences when events are loaded
  useEffect(() => {
    if (!loading && events.length > 0 && region && !prefsLoaded) {
      const prefs = getStoredPreferences(region.id);
      if (prefs) {
        // Only apply city if it exists in current events
        const availableCities = [...new Set(events.map(e => e.city).filter(Boolean))];
        if (prefs.city && availableCities.includes(prefs.city)) {
          setSelectedCity(prefs.city);
        }
        // Only apply tags that exist in current events
        const availableTags = [...new Set(events.flatMap(e => e.tags))];
        const validTags = prefs.tags.filter(t => availableTags.includes(t));
        if (validTags.length > 0) {
          setSelectedTags(validTags);
        }
        setHasPrefs(true);
      }
      setPrefsLoaded(true);
    }
  }, [loading, events, region, prefsLoaded]);

  // Check if preferences exist for current region
  useEffect(() => {
    if (region) {
      const prefs = getStoredPreferences(region.id);
      setHasPrefs(!!prefs);
    }
  }, [region]);

  const handleRegionChange = (newRegion: Region) => {
    setRegion(newRegion);
    localStorage.setItem(STORAGE_KEY, newRegion.id);
    // Reset filters when changing region
    setSelectedCity('');
    setSelectedTags([]);
    setSearchQuery('');
    setPrefsLoaded(false);
    // Check if new region has prefs
    const prefs = getStoredPreferences(newRegion.id);
    setHasPrefs(!!prefs);
  };

  const savePreferences = useCallback(() => {
    if (!region) return;
    const prefs: Preferences = {
      city: selectedCity,
      tags: selectedTags,
    };
    localStorage.setItem(`${PREFS_KEY}-${region.id}`, JSON.stringify(prefs));
    setHasPrefs(true);
  }, [region, selectedCity, selectedTags]);

  const clearPreferences = useCallback(() => {
    if (!region) return;
    localStorage.removeItem(`${PREFS_KEY}-${region.id}`);
    setHasPrefs(false);
    setSelectedCity('');
    setSelectedTags([]);
  }, [region]);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const searchable = [
          event.title,
          event.venue,
          event.city,
          event.organizers,
          ...event.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!searchable.includes(query)) return false;
      }

      // City filter
      if (selectedCity && event.city !== selectedCity) return false;

      // Tags filter
      if (selectedTags.length > 0) {
        const hasTag = selectedTags.some((tag) => event.tags.includes(tag));
        if (!hasTag) return false;
      }

      return true;
    });
  }, [events, searchQuery, selectedCity, selectedTags]);

  // Show region picker if no region selected
  if (!region) {
    return <RegionPicker onSelect={handleRegionChange} />;
  }

  return (
    <div className="app">
      <Header
        region={region}
        onRegionChange={handleRegionChange}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="main">
        <div className="main-content">
          <Filters
            events={events}
            selectedTags={selectedTags}
            onTagsChange={setSelectedTags}
            selectedCity={selectedCity}
            onCityChange={setSelectedCity}
            onSavePrefs={savePreferences}
            onClearPrefs={clearPreferences}
            hasPrefs={hasPrefs}
          />

          <EventList
            events={filteredEvents}
            loading={loading}
            error={error}
            onEventClick={setSelectedEvent}
          />
        </div>
      </main>

      <footer className="footer">
        <p>damnsonwheredyoufindthis.com</p>
      </footer>

      {selectedEvent && (
        <EventModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  );
}

export default App;
