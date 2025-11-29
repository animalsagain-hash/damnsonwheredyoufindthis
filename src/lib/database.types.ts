// Generated types for Supabase tables
// Run `npx supabase gen types typescript` to regenerate

export interface Database {
  public: {
    Tables: {
      artists: {
        Row: {
          id: string;
          name: string;
          normalized_name: string;
          ra_id: string | null;
          songkick_id: string | null;
          bandsintown_id: string | null;
          spotify_id: string | null;
          soundcloud_url: string | null;
          bandcamp_url: string | null;
          image_url: string | null;
          genres: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          normalized_name: string;
          ra_id?: string | null;
          songkick_id?: string | null;
          bandsintown_id?: string | null;
          spotify_id?: string | null;
          soundcloud_url?: string | null;
          bandcamp_url?: string | null;
          image_url?: string | null;
          genres?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          normalized_name?: string;
          ra_id?: string | null;
          songkick_id?: string | null;
          bandsintown_id?: string | null;
          spotify_id?: string | null;
          soundcloud_url?: string | null;
          bandcamp_url?: string | null;
          image_url?: string | null;
          genres?: string[];
          created_at?: string;
          updated_at?: string;
        };
      };
      venues: {
        Row: {
          id: string;
          name: string;
          normalized_name: string;
          city: string | null;
          region: string | null;
          address: string | null;
          lat: number | null;
          lng: number | null;
          ra_id: string | null;
          songkick_id: string | null;
          google_place_id: string | null;
          website: string | null;
          capacity: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          normalized_name: string;
          city?: string | null;
          region?: string | null;
          address?: string | null;
          lat?: number | null;
          lng?: number | null;
          ra_id?: string | null;
          songkick_id?: string | null;
          google_place_id?: string | null;
          website?: string | null;
          capacity?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          normalized_name?: string;
          city?: string | null;
          region?: string | null;
          address?: string | null;
          lat?: number | null;
          lng?: number | null;
          ra_id?: string | null;
          songkick_id?: string | null;
          google_place_id?: string | null;
          website?: string | null;
          capacity?: number | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      hosts: {
        Row: {
          id: string;
          name: string;
          normalized_name: string;
          region: string | null;
          website: string | null;
          instagram: string | null;
          ra_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          normalized_name: string;
          region?: string | null;
          website?: string | null;
          instagram?: string | null;
          ra_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          normalized_name?: string;
          region?: string | null;
          website?: string | null;
          instagram?: string | null;
          ra_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      events: {
        Row: {
          id: string;
          source: string;
          source_id: string;
          title: string;
          normalized_title: string;
          event_date: string;
          start_time: string | null;
          end_time: string | null;
          venue_id: string | null;
          venue_name: string | null;
          region: string;
          price: string | null;
          age_restriction: string | null;
          description: string | null;
          flyer_url: string | null;
          event_url: string | null;
          attending_count: number | null;
          tags: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          source: string;
          source_id: string;
          title: string;
          normalized_title: string;
          event_date: string;
          start_time?: string | null;
          end_time?: string | null;
          venue_id?: string | null;
          venue_name?: string | null;
          region: string;
          price?: string | null;
          age_restriction?: string | null;
          description?: string | null;
          flyer_url?: string | null;
          event_url?: string | null;
          attending_count?: number | null;
          tags?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          source?: string;
          source_id?: string;
          title?: string;
          normalized_title?: string;
          event_date?: string;
          start_time?: string | null;
          end_time?: string | null;
          venue_id?: string | null;
          venue_name?: string | null;
          region?: string;
          price?: string | null;
          age_restriction?: string | null;
          description?: string | null;
          flyer_url?: string | null;
          event_url?: string | null;
          attending_count?: number | null;
          tags?: string[];
          created_at?: string;
          updated_at?: string;
        };
      };
      event_artists: {
        Row: {
          event_id: string;
          artist_id: string;
          billing_order: number;
        };
        Insert: {
          event_id: string;
          artist_id: string;
          billing_order?: number;
        };
        Update: {
          event_id?: string;
          artist_id?: string;
          billing_order?: number;
        };
      };
      event_hosts: {
        Row: {
          event_id: string;
          host_id: string;
        };
        Insert: {
          event_id: string;
          host_id: string;
        };
        Update: {
          event_id?: string;
          host_id?: string;
        };
      };
      links: {
        Row: {
          id: string;
          entity_type: string;
          entity_id: string;
          url: string;
          link_type: string;
          platform: string | null;
          label: string | null;
          source: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          entity_type: string;
          entity_id: string;
          url: string;
          link_type: string;
          platform?: string | null;
          label?: string | null;
          source?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          entity_type?: string;
          entity_id?: string;
          url?: string;
          link_type?: string;
          platform?: string | null;
          label?: string | null;
          source?: string;
          created_at?: string;
        };
      };
      votes: {
        Row: {
          id: string;
          link_id: string;
          voter_token: string;
          region: string;
          tags: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          link_id: string;
          voter_token: string;
          region: string;
          tags?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          link_id?: string;
          voter_token?: string;
          region?: string;
          tags?: string[];
          created_at?: string;
        };
      };
      user_preferences: {
        Row: {
          id: string;
          voter_token: string | null;
          user_id: string | null;
          region: string | null;
          favorite_tags: string[];
          favorite_artists: string[];
          favorite_venues: string[];
          favorite_hosts: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          voter_token?: string | null;
          user_id?: string | null;
          region?: string | null;
          favorite_tags?: string[];
          favorite_artists?: string[];
          favorite_venues?: string[];
          favorite_hosts?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          voter_token?: string | null;
          user_id?: string | null;
          region?: string | null;
          favorite_tags?: string[];
          favorite_artists?: string[];
          favorite_venues?: string[];
          favorite_hosts?: string[];
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: {
      vote_counts: {
        Row: {
          link_id: string;
          region: string;
          total_votes: number;
          recent_votes: number;
          monthly_votes: number;
        };
      };
    };
    Functions: {
      refresh_vote_counts: {
        Args: Record<string, never>;
        Returns: void;
      };
      get_entity_links: {
        Args: {
          p_entity_type: string;
          p_entity_id: string;
          p_region: string;
          p_tags?: string[];
          p_voter_token?: string;
        };
        Returns: {
          link_id: string;
          url: string;
          link_type: string;
          platform: string;
          label: string;
          total_votes: number;
          similar_votes: number;
          user_voted: boolean;
        }[];
      };
      upsert_artist: {
        Args: {
          p_name: string;
          p_ra_id?: string;
          p_songkick_id?: string;
          p_bandsintown_id?: string;
        };
        Returns: string;
      };
      upsert_venue: {
        Args: {
          p_name: string;
          p_region: string;
          p_city?: string;
          p_ra_id?: string;
        };
        Returns: string;
      };
    };
  };
}
