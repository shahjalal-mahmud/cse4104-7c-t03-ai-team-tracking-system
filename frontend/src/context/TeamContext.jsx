import { createContext, useContext, useMemo } from 'react';
import { teamApi } from '../api/teamApi.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from './AuthContext.jsx';

const TeamContext = createContext(null);
const NO_TEAM = { data: null, meta: null };

export function TeamProvider({ children }) {
  const { user, isStudent } = useAuth();
  const { data, loading, error, reload } = useApi(
    () => (isStudent ? teamApi.getMine() : Promise.resolve(NO_TEAM)),
    [isStudent, user?.id],
  );

  const value = useMemo(() => {
    const team = isStudent ? data : null;
    return {
      team,
      membership: team?.myMembership ?? null,
      isLeader: Boolean(team?.myMembership?.isLeader),
      hasTeam: Boolean(team),
      loading: isStudent && loading,
      error: isStudent ? error : null,
      reload,
    };
  }, [data, isStudent, loading, error, reload]);

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMyTeam() {
  return useContext(TeamContext);
}
