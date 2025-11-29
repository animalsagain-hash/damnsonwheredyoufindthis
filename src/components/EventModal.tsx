import { useState } from 'react';
import type { Event } from '../types';
import { ArtistLinks } from './ArtistLinks';
import { useVoting } from '../lib/VotingContext';
import './EventModal.css';

interface EventModalProps {
  event: Event;
  onClose: () => void;
}

export function EventModal({ event, onClose }: EventModalProps) {
  const { isEnabled, vote, unvote, hasVoted, getVoteCount } = useVoting();
  const [votingLinkId, setVotingLinkId] = useState<string | null>(null);

  // Extract artists from event - either from artists array or parse from title
  const artists = event.artists && event.artists.length > 0
    ? event.artists
    : parseArtistsFromTitle(event.title);

  const handleVote = async (linkId: string) => {
    if (votingLinkId) return; // Prevent double-click
    setVotingLinkId(linkId);

    if (hasVoted(linkId)) {
      await unvote(linkId);
    } else {
      // TODO: Get region from user preferences
      await vote(linkId, 'unknown', event.tags);
    }

    setVotingLinkId(null);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>

        <div className="modal-header">
          <div className="modal-date">
            <span className="modal-day">{event.dayOfWeek}</span>
            <span className="modal-date-text">{event.date}</span>
            {event.time && <span className="modal-time">{event.time}</span>}
          </div>

          <div className="modal-info">
            <h2 className="modal-title">{event.title}</h2>

            <div className="modal-venue">
              <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
              <span>{event.venue}</span>
              {event.city && <span className="modal-city">({event.city})</span>}
            </div>

            <div className="modal-meta">
              {event.attending !== undefined && event.attending > 0 && (
                <span className="meta-item attending">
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
                <span className="meta-item">
                  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="1" x2="12" y2="23"/>
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                  </svg>
                  {event.price}
                </span>
              )}
              {event.age && (
                <span className="meta-item">
                  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                    <circle cx="12" cy="7" r="4"/>
                  </svg>
                  {event.age}
                </span>
              )}
            </div>

            {event.tags.length > 0 && (
              <div className="modal-tags">
                {event.tags.map((tag, i) => (
                  <span key={i} className="tag">{tag}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        {artists.length > 0 && (
          <div className="modal-artists">
            <h3 className="section-title">Artists on the Bill</h3>
            <p className="section-subtitle">Click to find their music</p>
            <ArtistLinks artists={artists} />
          </div>
        )}

        <div className="modal-links">
          <h3 className="section-title">Links</h3>
          {isEnabled && (
            <p className="section-subtitle">Upvote the best links to help others find them</p>
          )}

          <div className="links-list">
            {event.eventUrl && (
              <div className="link-row">
                <a
                  href={event.eventUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="modal-button primary"
                >
                  View Event Page
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                    <polyline points="15,3 21,3 21,9"/>
                    <line x1="10" y1="14" x2="21" y2="3"/>
                  </svg>
                </a>
                {isEnabled && (
                  <button
                    className={`upvote-button ${hasVoted(`event-${event.id}`) ? 'voted' : ''}`}
                    onClick={() => handleVote(`event-${event.id}`)}
                    disabled={votingLinkId === `event-${event.id}`}
                    title={hasVoted(`event-${event.id}`) ? 'Remove upvote' : 'Upvote this link'}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 19V5M5 12l7-7 7 7"/>
                    </svg>
                    <span className="vote-count">{getVoteCount(`event-${event.id}`) || ''}</span>
                  </button>
                )}
              </div>
            )}
            {event.links.map((link, i) => {
              const linkId = `link-${event.id}-${i}`;
              return (
                <div key={i} className="link-row">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="modal-button secondary"
                  >
                    {link.label}
                  </a>
                  {isEnabled && (
                    <button
                      className={`upvote-button ${hasVoted(linkId) ? 'voted' : ''}`}
                      onClick={() => handleVote(linkId)}
                      disabled={votingLinkId === linkId}
                      title={hasVoted(linkId) ? 'Remove upvote' : 'Upvote this link'}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 19V5M5 12l7-7 7 7"/>
                      </svg>
                      <span className="vote-count">{getVoteCount(linkId) || ''}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper to extract artist names from event titles
function parseArtistsFromTitle(title: string): string[] {
  // Common separators in event titles
  // "Artist1, Artist2, Artist3 @ Venue" or "Artist1 b2b Artist2"

  // Remove venue part if present
  let artistPart = title.split('@')[0].trim();
  artistPart = artistPart.split(' at ')[0].trim();

  // Remove common prefixes
  artistPart = artistPart.replace(/^(presents?|featuring|feat\.?|ft\.?|w\/|with)\s*/i, '');

  // Split by common separators
  const separators = /\s*[,&]\s*|\s+b2b\s+|\s+vs\.?\s+|\s+x\s+/i;
  const artists = artistPart.split(separators)
    .map(a => a.trim())
    .filter(a => a.length > 0 && a.length < 50); // Filter out junk

  return artists;
}
