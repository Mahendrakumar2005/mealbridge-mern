import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    setUser(res.data.data.user);
    setToken(res.data.data.token);
    setLoading(false);
    localStorage.setItem('mealbridge_token', res.data.data.token);
    return res.data;
  };

  const register = async (data) => {
    const res = await api.post('/auth/register', data);
    setUser(res.data.data.user);
    setToken(res.data.data.token);
    setLoading(false);
    localStorage.setItem('mealbridge_token', res.data.data.token);
    return res.data;
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('mealbridge_token');
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
