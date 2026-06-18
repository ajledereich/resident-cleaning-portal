import React, { createContext, useContext, useState, useCallback } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [resident, setResident] = useState(() => {
    try { return JSON.parse(localStorage.getItem('resident')); } catch { return null; }
  });

  const login = useCallback((token, residentData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('resident', JSON.stringify(residentData));
    setResident(residentData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('resident');
    setResident(null);
  }, []);

  return (
    <AuthContext.Provider value={{ resident, login, logout, isAuthenticated: !!resident }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function authFetch(url, options = {}) {
  const token = localStorage.getItem('token');
  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
}
