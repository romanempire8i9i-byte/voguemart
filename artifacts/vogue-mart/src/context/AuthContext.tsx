import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
}

interface AuthContextType {
  token: string | null;
  role: 'customer' | 'admin' | null;
  user: User | null;
  login: (token: string, role: 'customer' | 'admin', user: User) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<'customer' | 'admin' | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const storedToken = localStorage.getItem('vogue_token');
    const storedRole = localStorage.getItem('vogue_role') as 'customer' | 'admin' | null;
    const storedUser = localStorage.getItem('vogue_user');

    if (storedToken && storedRole && storedUser) {
      setToken(storedToken);
      setRole(storedRole);
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const login = (newToken: string, newRole: 'customer' | 'admin', newUser: User) => {
    localStorage.setItem('vogue_token', newToken);
    localStorage.setItem('vogue_role', newRole);
    localStorage.setItem('vogue_user', JSON.stringify(newUser));
    setToken(newToken);
    setRole(newRole);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('vogue_token');
    localStorage.removeItem('vogue_role');
    localStorage.removeItem('vogue_user');
    setToken(null);
    setRole(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        role,
        user,
        login,
        logout,
        isAuthenticated: !!token,
        isAdmin: role === 'admin',
      }}
    >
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
