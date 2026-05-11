import React, { createContext, useContext, useState, useEffect } from 'react';

interface User {
  username: string;
  token: string;
  rol_id: number;
}

interface AuthContextType {
  user: User | null;
  login: (token: string, username: string, rol_id: number) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('shipcontrol_auth');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const login = (token: string, username: string, rol_id: number) => {
    const userData = { token, username, rol_id };
    setUser(userData);
    localStorage.setItem('shipcontrol_auth', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('shipcontrol_auth');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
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
