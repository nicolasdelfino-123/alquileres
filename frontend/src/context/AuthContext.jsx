import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { authApi } from '../lib/api';
import { AUTH_EXPIRED_EVENT, TOKEN_KEY } from '../lib/config';

const AuthContext = createContext(null);
const ACTIVITY_KEY = 'pako.last-activity';
const IDLE_LIMIT = 30 * 60 * 1000;
function expiry(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).exp * 1000;
  } catch { return 0; }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [expired, setExpired] = useState(false);
  const refreshing = useRef(false);

  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(ACTIVITY_KEY);
    setToken(null); setUser(null); setLoading(false); setError('');
  };
  useEffect(() => {
    const onExpired = () => { logout(); setExpired(true); };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  useEffect(() => {
    if (!token) return;
    const remaining = expiry(token) - Date.now();
    if (!Number.isFinite(remaining) || remaining <= 0) {
      logout(); setExpired(true); return;
    }
    const timer = setTimeout(() => { logout(); setExpired(true); }, Math.min(remaining, 2147483647));
    const controller = new AbortController();
    setLoading((current) => current || !user); setError('');
    authApi.me(controller.signal).then(setUser).catch((failure) => {
      if (failure.name !== 'AbortError' && failure.status !== 401) setError(failure.message);
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => { clearTimeout(timer); controller.abort(); };
  }, [token, retry]);

  useEffect(() => {
    if (!token) return;
    if (!sessionStorage.getItem(ACTIVITY_KEY)) sessionStorage.setItem(ACTIVITY_KEY, String(Date.now()));
    let cancelled = false;
    const check = async (activity = false) => {
      const now = Date.now();
      const last = Number(sessionStorage.getItem(ACTIVITY_KEY)) || now;
      if (now - last >= IDLE_LIMIT) { logout(); setExpired(true); return; }
      if (activity) sessionStorage.setItem(ACTIVITY_KEY, String(now));
      const currentToken = sessionStorage.getItem(TOKEN_KEY);
      if (!currentToken || expiry(currentToken) - now > 10 * 60 * 1000 || refreshing.current) return;
      refreshing.current = true;
      try {
        const result = await authApi.refresh();
        if (!cancelled && sessionStorage.getItem(TOKEN_KEY) === currentToken && result.access_token) {
          sessionStorage.setItem(TOKEN_KEY, result.access_token);
          setToken(result.access_token);
        }
      } catch (failure) {
        if (failure.status !== 401 && !cancelled) setError(failure.message);
      } finally { refreshing.current = false; }
    };
    const onActivity = () => check(true);
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((event) => window.addEventListener(event, onActivity, { passive: true }));
    const timer = setInterval(() => check(false), 30000);
    check(false);
    return () => { cancelled = true; clearInterval(timer); events.forEach((event) => window.removeEventListener(event, onActivity)); };
  }, [token]);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    if (!data?.access_token || !data?.user) throw new Error('La respuesta de acceso no es válida.');
    sessionStorage.setItem(TOKEN_KEY, data.access_token);
    sessionStorage.setItem(ACTIVITY_KEY, String(Date.now()));
    setExpired(false); setError(''); setUser(data.user); setToken(data.access_token);
  };

  return <AuthContext.Provider value={{ user, token, loading, error, expired, login, logout, retry: () => setRetry((value) => value + 1) }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
