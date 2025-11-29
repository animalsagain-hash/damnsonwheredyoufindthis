import type { Event } from '../types';
import './EventCard.css';

interface EventCardProps {
  event: Event;
  onClick?: () => void;
}

export function EventCard({ event, onClick }: EventCardProps) {
  const handleClick = (e: React.MouseEvent) => {
    // Don't trigger modal if clicking a link
    if ((e.target as HTMLElement).closest('a')) return;
    onClick?.();
  };

  return (
    <article
      className={`event-card ${event.source} ${onClick ? 'clickable' : ''}`}
      onClick={handleClick}
    >
      <div className="event-date">
        <span className="day-of-week">{event.dayOfWeek}</span>
        <span className="date">{event.date}</span>
        {event.time && <span className="time">{event.time}</span>}
      </div>

      <div className="event-details">
        <div className="event-header">
          <h3 className="event-title">{event.title}</h3>
          <span className={`source-badge ${event.source}`}>
            {event.source === 'ra' ? 'RA' : event.source === 'edmtrain' ? 'Edmtrain' : '19hz'}
          </span>
        </div>

        {/* Show artists for RA events */}
        {event.artists && event.artists.length > 0 && (
          <div className="event-artists">
            {event.artists.slice(0, 5).join(', ')}
            {event.artists.length > 5 && ` +${event.artists.length - 5} more`}
          </div>
        )}

        <div className="event-venue">
          <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          <span>{event.venue}</span>
          {event.city && <span className="city">({event.city})</span>}
        </div>

        {event.tags.length > 0 && (
          <div className="event-tags">
            {event.tags.slice(0, 5).map((tag, i) => (
              <span key={i} className="tag">{tag}</span>
            ))}
            {event.tags.length > 5 && (
              <span className="tag more">+{event.tags.length - 5}</span>
            )}
          </div>
        )}

        <div className="event-meta">
          {event.attending !== undefined && event.attending > 0 && (
            <span className="attending">
              <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              {event.attending} going
            </span>
          )}
          {event.price && (
            <span className="price">
              <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="1" x2="12" y2="23"/>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
              </svg>
              {event.price}
            </span>
          )}
          {event.age && (
            <span className="age">
              <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              {event.age}
            </span>
          )}
          {event.organizers && (
            <span className="organizers">
              <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              {event.organizers}
            </span>
          )}
        </div>

        {event.links.length > 0 && (
          <div className="event-links">
            {event.links.map((link, i) => (
              <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" className="link">
                {link.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
