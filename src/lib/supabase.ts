import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Create client only if credentials are available
// Using 'any' for now until we connect to a real Supabase project
export const supabase: SupabaseClient | null = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Check if Supabase is configured
export const isSupabaseConfigured = () => !!supabase;

// ============================================
// VOTER TOKEN (anonymous identity)
// ============================================

const VOTER_TOKEN_KEY = 'damnson_voter_token';

async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function generateFingerprint(): string {
  return [
    navigator.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency || 0,
    navigator.maxTouchPoints || 0,
  ].join('|');
}

export async function getVoterToken(): Promise<string> {
  // Check localStorage first
  const stored = localStorage.getItem(VOTER_TOKEN_KEY);
  if (stored) return stored;

  // Generate from fingerprint
  const fingerprint = generateFingerprint();
  const token = await sha256(fingerprint + navigator.userAgent + 'damnson_salt');

  localStorage.setItem(VOTER_TOKEN_KEY, token);
  return token;
}

// ============================================
// VOTING API
// ============================================

export interface VoteContext {
  region: string;
  tags: string[];
}

export async function castVote(
  linkId: string,
  context: VoteContext
): Promise<{ success: boolean; error?: string; voteCount?: number }> {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  try {
    const voterToken = await getVoterToken();

    const { error } = await supabase
      .from('votes')
      .insert({
        link_id: linkId,
        voter_token: voterToken,
        region: context.region,
        tags: context.tags,
      });

    if (error) {
      if (error.code === '23505') {
        return { success: false, error: 'already_voted' };
      }
      throw error;
    }

    // Get updated vote count
    const { count } = await supabase
      .from('votes')
      .select('*', { count: 'exact', head: true })
      .eq('link_id', linkId);

    return { success: true, voteCount: count || 0 };
  } catch (err) {
    console.error('Vote error:', err);
    return { success: false, error: 'Failed to cast vote' };
  }
}

export async function removeVote(linkId: string): Promise<{ success: boolean; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  try {
    const voterToken = await getVoterToken();

    const { error } = await supabase
      .from('votes')
      .delete()
      .eq('link_id', linkId)
      .eq('voter_token', voterToken);

    if (error) throw error;
    return { success: true };
  } catch (err) {
    console.error('Remove vote error:', err);
    return { success: false, error: 'Failed to remove vote' };
  }
}

// ============================================
// LINKS API
// ============================================

export interface LinkWithVotes {
  id: string;
  url: string;
  link_type: string;
  platform: string | null;
  label: string | null;
  total_votes: number;
  user_voted: boolean;
}

export async function getLinksForEntity(
  entityType: 'event' | 'artist' | 'venue' | 'host',
  entityId: string,
  _context: VoteContext
): Promise<LinkWithVotes[]> {
  if (!supabase) return [];

  try {
    const voterToken = await getVoterToken();

    // Get links with vote counts
    const { data: links, error } = await supabase
      .from('links')
      .select(`
        id,
        url,
        link_type,
        platform,
        label
      `)
      .eq('entity_type', entityType)
      .eq('entity_id', entityId);

    if (error) throw error;
    if (!links) return [];

    // Get vote counts and user's votes
    const linkIds = links.map(l => l.id);

    const [voteCounts, userVotes] = await Promise.all([
      supabase
        .from('votes')
        .select('link_id')
        .in('link_id', linkIds),
      supabase
        .from('votes')
        .select('link_id')
        .in('link_id', linkIds)
        .eq('voter_token', voterToken),
    ]);

    // Count votes per link
    const voteCountMap: Record<string, number> = {};
    (voteCounts.data || []).forEach(v => {
      voteCountMap[v.link_id] = (voteCountMap[v.link_id] || 0) + 1;
    });

    const userVotedSet = new Set((userVotes.data || []).map(v => v.link_id));

    // Combine and sort
    const result: LinkWithVotes[] = links.map(link => ({
      id: link.id,
      url: link.url,
      link_type: link.link_type,
      platform: link.platform,
      label: link.label,
      total_votes: voteCountMap[link.id] || 0,
      user_voted: userVotedSet.has(link.id),
    }));

    // Sort by votes, then random for ties
    result.sort((a, b) => b.total_votes - a.total_votes);

    return result;
  } catch (err) {
    console.error('Get links error:', err);
    return [];
  }
}

export async function submitLink(
  entityType: 'event' | 'artist' | 'venue' | 'host',
  entityId: string,
  url: string,
  linkType: string,
  platform?: string,
  label?: string
): Promise<{ success: boolean; linkId?: string; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  try {
    const { data, error } = await supabase
      .from('links')
      .insert({
        entity_type: entityType,
        entity_id: entityId,
        url,
        link_type: linkType,
        platform,
        label,
        source: 'user_submitted',
      })
      .select('id')
      .single();

    if (error) {
      if (error.code === '23505') {
        return { success: false, error: 'Link already exists' };
      }
      throw error;
    }

    return { success: true, linkId: data.id };
  } catch (err) {
    console.error('Submit link error:', err);
    return { success: false, error: 'Failed to submit link' };
  }
}

// ============================================
// ENTITIES API
// ============================================

export async function getArtist(id: string) {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('artists')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Get artist error:', error);
    return null;
  }

  return data;
}

export async function getVenue(id: string) {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('venues')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Get venue error:', error);
    return null;
  }

  return data;
}

export async function searchArtists(query: string, limit = 10) {
  if (!supabase) return [];

  const normalized = query.toLowerCase().replace(/[^a-z0-9]/g, '');

  const { data, error } = await supabase
    .from('artists')
    .select('id, name, image_url, genres')
    .ilike('normalized_name', `%${normalized}%`)
    .limit(limit);

  if (error) {
    console.error('Search artists error:', error);
    return [];
  }

  return data || [];
}

export async function searchVenues(query: string, region?: string, limit = 10) {
  if (!supabase) return [];

  const normalized = query.toLowerCase().replace(/[^a-z0-9]/g, '');

  let queryBuilder = supabase
    .from('venues')
    .select('id, name, city, region')
    .ilike('normalized_name', `%${normalized}%`);

  if (region) {
    queryBuilder = queryBuilder.eq('region', region);
  }

  const { data, error } = await queryBuilder.limit(limit);

  if (error) {
    console.error('Search venues error:', error);
    return [];
  }

  return data || [];
}

// ============================================
// USER PREFERENCES
// ============================================

export interface UserPreferences {
  region?: string;
  favorite_tags: string[];
  favorite_artists: string[];
  favorite_venues: string[];
  favorite_hosts: string[];
}

export async function getUserPreferences(): Promise<UserPreferences | null> {
  if (!supabase) return null;

  try {
    const voterToken = await getVoterToken();

    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('voter_token', voterToken)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
      throw error;
    }

    return data || null;
  } catch (err) {
    console.error('Get preferences error:', err);
    return null;
  }
}

export async function saveUserPreferences(prefs: Partial<UserPreferences>): Promise<boolean> {
  if (!supabase) return false;

  try {
    const voterToken = await getVoterToken();

    const { error } = await supabase
      .from('user_preferences')
      .upsert({
        voter_token: voterToken,
        ...prefs,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'voter_token',
      });

    if (error) throw error;
    return true;
  } catch (err) {
    console.error('Save preferences error:', err);
    return false;
  }
}

// ============================================
// COMMUNITY CHARTS
// ============================================

export interface ChartEntry {
  entity_id: string;
  entity_name: string;
  platform: string;
  vote_count: number;
  url: string;
}

export async function getTopArtistsByPlatform(
  platform: string,
  region: string,
  tags: string[] = [],
  limit = 10
): Promise<ChartEntry[]> {
  if (!supabase) return [];

  try {
    // This is a complex query - we'd need a custom function in Supabase
    // For now, return empty - we'll implement this when we have more data
    console.log('getTopArtistsByPlatform not yet implemented', { platform, region, tags, limit });
    return [];
  } catch (err) {
    console.error('Get top artists error:', err);
    return [];
  }
}
