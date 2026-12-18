import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi.js';
import { TOKEN_KEY } from '../api/client.js';
import Spinner from '../components/common/Spinner.jsx';

const AuthContext = createContext(null);
const homeFor = (role) => (role === 'instructor' ? '/instructor' : '/dashboard');

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return undefined;
    let cancelled = false;
    authApi
      .me()
      .then(({ data }) => {
        if (!cancelled) setUser(data);
      })
      .catch((err) => {
        if (!cancelled && err.code === 'UNAUTHENTICATED') localStorage.removeItem(TOKEN_KEY);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const startSession = useCallback(
    ({ token, user: next }) => {
      localStorage.setItem(TOKEN_KEY, token);
      setUser(next);
      navigate(homeFor(next.role), { replace: true });
      return next;
    },
    [navigate],
  );

  const login = useCallback(
    async (email, password) => {
      const { data } = await authApi.login({ email, password });
      return startSession(data);
    },
    [startSession],
  );

  const register = useCallback(
    async (body) => {
      const { data } = await authApi.register(body);
      return startSession(data);
    },
    [startSession],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      isInstructor: user?.role === 'instructor',
      isStudent: user?.role === 'student',
    }),
    [user, loading, login, register, logout],
  );

  if (loading) return <Spinner label="Loading…" />;
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
