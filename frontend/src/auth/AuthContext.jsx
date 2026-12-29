import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as api from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [verificare, setVerificare] = useState(Boolean(api.getToken()));

  const logout = useCallback(() => {
    api.setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    api.setUnauthorizedHandler(logout);
    if (!api.getToken()) return;
    api
      .fetchMe()
      .then(setUser)
      .catch(logout)
      .finally(() => setVerificare(false));
  }, [logout]);

  async function login(email, parola) {
    const { token, user } = await api.login(email, parola);
    api.setToken(token);
    setUser(user);
  }

  async function register(nume, email, parola) {
    const { token, user } = await api.register(nume, email, parola);
    api.setToken(token);
    setUser(user);
  }

  return (
    <AuthContext.Provider value={{ user, verificare, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth trebuie folosit în interiorul <AuthProvider>");
  return ctx;
}
