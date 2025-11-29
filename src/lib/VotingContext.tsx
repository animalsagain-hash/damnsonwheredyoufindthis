import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { castVote, removeVote, getVoterToken, isSupabaseConfigured } from './supabase';

interface VotingState {
  userVotes: Set<string>; // Set of link IDs the user has voted on
  voteCounts: Record<string, number>; // link_id -> count
}

interface VotingContextValue {
  isEnabled: boolean;
  userVotes: Set<string>;
  voteCounts: Record<string, number>;
  vote: (linkId: string, region: string, tags: string[]) => Promise<boolean>;
  unvote: (linkId: string) => Promise<boolean>;
  hasVoted: (linkId: string) => boolean;
  getVoteCount: (linkId: string) => number;
  setVoteCounts: (counts: Record<string, number>) => void;
  setUserVotes: (votes: string[]) => void;
}

const VotingContext = createContext<VotingContextValue | null>(null);

export function VotingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<VotingState>({
    userVotes: new Set(),
    voteCounts: {},
  });

  const isEnabled = isSupabaseConfigured();

  // Initialize voter token on mount
  useEffect(() => {
    if (isEnabled) {
      getVoterToken().catch(console.error);
    }
  }, [isEnabled]);

  const vote = useCallback(async (linkId: string, region: string, tags: string[]): Promise<boolean> => {
    if (!isEnabled) return false;

    // Optimistic update
    setState(prev => ({
      ...prev,
      userVotes: new Set([...prev.userVotes, linkId]),
      voteCounts: {
        ...prev.voteCounts,
        [linkId]: (prev.voteCounts[linkId] || 0) + 1,
      },
    }));

    const result = await castVote(linkId, { region, tags });

    if (!result.success) {
      // Rollback on failure
      setState(prev => {
        const newVotes = new Set(prev.userVotes);
        newVotes.delete(linkId);
        return {
          ...prev,
          userVotes: newVotes,
          voteCounts: {
            ...prev.voteCounts,
            [linkId]: Math.max(0, (prev.voteCounts[linkId] || 0) - 1),
          },
        };
      });
      return false;
    }

    // Update with actual count from server
    if (result.voteCount !== undefined) {
      setState(prev => ({
        ...prev,
        voteCounts: {
          ...prev.voteCounts,
          [linkId]: result.voteCount!,
        },
      }));
    }

    return true;
  }, [isEnabled]);

  const unvote = useCallback(async (linkId: string): Promise<boolean> => {
    if (!isEnabled) return false;

    // Optimistic update
    setState(prev => {
      const newVotes = new Set(prev.userVotes);
      newVotes.delete(linkId);
      return {
        ...prev,
        userVotes: newVotes,
        voteCounts: {
          ...prev.voteCounts,
          [linkId]: Math.max(0, (prev.voteCounts[linkId] || 0) - 1),
        },
      };
    });

    const result = await removeVote(linkId);

    if (!result.success) {
      // Rollback on failure
      setState(prev => ({
        ...prev,
        userVotes: new Set([...prev.userVotes, linkId]),
        voteCounts: {
          ...prev.voteCounts,
          [linkId]: (prev.voteCounts[linkId] || 0) + 1,
        },
      }));
      return false;
    }

    return true;
  }, [isEnabled]);

  const hasVoted = useCallback((linkId: string): boolean => {
    return state.userVotes.has(linkId);
  }, [state.userVotes]);

  const getVoteCount = useCallback((linkId: string): number => {
    return state.voteCounts[linkId] || 0;
  }, [state.voteCounts]);

  const setVoteCounts = useCallback((counts: Record<string, number>) => {
    setState(prev => ({
      ...prev,
      voteCounts: { ...prev.voteCounts, ...counts },
    }));
  }, []);

  const setUserVotes = useCallback((votes: string[]) => {
    setState(prev => ({
      ...prev,
      userVotes: new Set(votes),
    }));
  }, []);

  const value: VotingContextValue = {
    isEnabled,
    userVotes: state.userVotes,
    voteCounts: state.voteCounts,
    vote,
    unvote,
    hasVoted,
    getVoteCount,
    setVoteCounts,
    setUserVotes,
  };

  return (
    <VotingContext.Provider value={value}>
      {children}
    </VotingContext.Provider>
  );
}

export function useVoting() {
  const context = useContext(VotingContext);
  if (!context) {
    throw new Error('useVoting must be used within a VotingProvider');
  }
  return context;
}
