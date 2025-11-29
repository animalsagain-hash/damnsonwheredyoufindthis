import type { Event } from '../types';
import { EventCard } from './EventCard';
import './EventList.css';

interface EventListProps {
  events: Event[];
  loading: boolean;
  error: string | null;
  onEventClick?: (event: Event) => void;
}

export function EventList({ events, loading, error, onEventClick }: EventListProps) {
  if (loading) {
    return (
      <div className="event-list-state">
        <div className="loader">
          <div className="loader-ring"></div>
        </div>
        <p>Loading events...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="event-list-state error">
        <svg className="error-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <p>Failed to load events</p>
        <span className="error-detail">{error}</span>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="event-list-state">
        <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <p>No events found</p>
        <span className="error-detail">Try adjusting your filters or search</span>
      </div>
    );
  }

  // Group events by date
  const eventsByDate = events.reduce((acc, event) => {
    const key = `${event.dayOfWeek}: ${event.date}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(event);
    return acc;
  }, {} as Record<string, Event[]>);

  return (
    <div className="event-list">
      {Object.entries(eventsByDate).map(([dateKey, dateEvents]) => (
        <section key={dateKey} className="date-section">
          <h2 className="date-header">{dateKey}</h2>
          <div className="date-events">
            {dateEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onClick={onEventClick ? () => onEventClick(event) : undefined}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
