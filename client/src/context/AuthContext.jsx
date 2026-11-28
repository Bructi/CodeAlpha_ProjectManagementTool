import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('pulse_token');
    const storedUser = localStorage.getItem('pulse_user');

    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
        // Verify with server in background
        api.get('/auth/me')
          .then(res => {
            setUser(res.data.user);
            localStorage.setItem('pulse_user', JSON.stringify(res.data.user));
          })
          .catch(() => {
            setUser(null);
            localStorage.removeItem('pulse_token');
            localStorage.removeItem('pulse_user');
          })
          .finally(() => setLoading(false));
      } catch (e) {
        setUser(null);
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('pulse_token', res.data.token);
    localStorage.setItem('pulse_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  };

  const register = async (name, email, password, avatarUrl) => {
    const res = await api.post('/auth/register', { name, email, password, avatarUrl });
    localStorage.setItem('pulse_token', res.data.token);
    localStorage.setItem('pulse_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('pulse_token');
    localStorage.removeItem('pulse_user');
    setUser(null);
  };

  const updateUser = (nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem('pulse_user', JSON.stringify(nextUser));
    } else {
      localStorage.removeItem('pulse_user');
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
