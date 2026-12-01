import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthService } from '../api/authService';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string, confirmPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Global Authentication Controller managing Firebase session state via onAuthStateChanged.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = AuthService.subscribeToAuthChanges((authenticatedUser) => {
      setUser(authenticatedUser);
      setIsLoading(false);
    });
    return unsubscribe;
  }, []);

  const signIn = async (email: string, password: string) => {
    const authenticatedUser = await AuthService.login(email, password);
    setUser(authenticatedUser);
  };

  const signUp = async (
    name: string,
    email: string,
    password: string,
    confirmPassword: string
  ) => {
    const createdUser = await AuthService.register(name, email, password, confirmPassword);
    setUser(createdUser);
  };

  const signOut = async () => {
    await AuthService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider.');
  }
  return ctx;
}
