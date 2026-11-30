import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, profileAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Authentication is intentionally scoped to this tab. Remove credentials
    // saved by older versions that offered persistent "remember me" login.
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    const storedToken = sessionStorage.getItem('token');
    const storedUser = sessionStorage.getItem('user');

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const response = await authAPI.login({ email, password });
    const { user: userData, token: tokenData } = response.data;
    setUser(userData);
    setToken(tokenData);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    sessionStorage.setItem('token', tokenData);
    sessionStorage.setItem('user', JSON.stringify(userData));
    return response.data;
  };

  const register = async (name, email, password) => {
    const response = await authAPI.register({ name, email, password });
    const { user: userData, token: tokenData } = response.data;
    setUser(userData);
    setToken(tokenData);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.setItem('token', tokenData);
    sessionStorage.setItem('user', JSON.stringify(userData));
    return response.data;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
  };

  const saveProfile = async (data) => {
    const response = await profileAPI.update(data);
    const profile = response.data;
    setUser((current) => {
      const updated = { ...current, name: profile.name, email: profile.email };
      sessionStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
    return profile;
  };

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    saveProfile,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
