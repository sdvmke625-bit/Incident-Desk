import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('incidentdesk-token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    api('/auth/me', { token })
      .then(({ user }) => setUser(user))
      .catch(() => {
        localStorage.removeItem('incidentdesk-token');
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);
  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      async signIn(path, values) {
        const data = await api(path, { method: 'POST', body: JSON.stringify(values) });
        localStorage.setItem('incidentdesk-token', data.token);
        setUser(data.user);
        setToken(data.token);
      },
      signOut() {
        localStorage.removeItem('incidentdesk-token');
        setToken(null);
        setUser(null);
      },
    }),
    [token, user, loading],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
