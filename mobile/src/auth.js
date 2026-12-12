import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api, setOnUnauthorized, setToken } from './api';

const TOKEN_KEY = 'tracciaspese_token';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(null);
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(async () => {
    setToken(null);
    setTokenState(null);
    setUser(null);
    try { await AsyncStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  }, []);

  // When the app opens, restore the saved login
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(TOKEN_KEY);
        if (saved) {
          setToken(saved);
          setTokenState(saved);
          setUser(await api('/auth/me'));
        }
      } catch (e) {
        if (e.status === 401) await logout(); // expired login; a network error keeps you logged in
      } finally {
        setReady(true);
      }
    })();
  }, [logout]);

  useEffect(() => { setOnUnauthorized(() => logout()); }, [logout]);

  const login = useCallback(async (email, password) => {
    const res = await api('/auth/login', {
      method: 'POST',
      form: { username: email.trim().toLowerCase(), password },
    });
    setToken(res.access_token);
    const me = await api('/auth/me');
    await AsyncStorage.setItem(TOKEN_KEY, res.access_token);
    setUser(me);
    setTokenState(res.access_token);
  }, []);

  const register = useCallback(async (name, email, password) => {
    await api('/auth/register', {
      method: 'POST',
      body: { name: name.trim(), email: email.trim().toLowerCase(), password },
    });
    await login(email, password);
  }, [login]);

  const value = useMemo(
    () => ({ token, user, ready, login, register, logout }),
    [token, user, ready, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
