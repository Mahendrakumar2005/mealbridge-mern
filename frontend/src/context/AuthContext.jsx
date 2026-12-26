import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('mealbridge_token');
    const storedUser = localStorage.getItem('mealbridge_user');
    if (storedToken && storedUser) {
      setToken(storedToken);
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('mealbridge_user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const nextUser = res.data.data.user;
    const nextToken = res.data.data.token;
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem('mealbridge_token', nextToken);
    localStorage.setItem('mealbridge_user', JSON.stringify(nextUser));
    return res.data;
  };

  const register = async (data) => {
    const res = await api.post('/auth/register', data);
    const nextUser = res.data.data.user;
    const nextToken = res.data.data.token;
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem('mealbridge_token', nextToken);
    localStorage.setItem('mealbridge_user', JSON.stringify(nextUser));
    return res.data;
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('mealbridge_token');
    localStorage.removeItem('mealbridge_user');
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
