import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserProfile, getUser } from '../lib/firebase';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: (phone: string) => Promise<boolean>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setUser: (user: UserProfile | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedPhone = localStorage.getItem('userPhone');
    if (savedPhone) {
      handleLogin(savedPhone);
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogin = async (phone: string): Promise<boolean> => {
    try {
      const profile = await getUser(phone);
      if (profile) {
        setUser(profile);
        localStorage.setItem('userPhone', phone);
        setLoading(false);
        return true;
      }
    } catch (error) {
      console.error("Login failed:", error);
    }
    setLoading(false);
    return false;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('userPhone');
  };

  const refreshUser = async () => {
    if (user) {
      const profile = await getUser(user.phone);
      if (profile) setUser(profile);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login: handleLogin, logout, refreshUser, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
