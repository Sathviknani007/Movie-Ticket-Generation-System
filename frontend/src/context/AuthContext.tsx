import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { authService } from '../services/authService';
import { registerUnauthorizedHandler } from '../services/api';
import type { Customer, LoginRequest, RegisterRequest } from '../types';
import { useToast } from './ToastContext';

interface AuthContextValue {
  customer: Customer | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginRequest) => Promise<Customer>;
  register: (payload: RegisterRequest) => Promise<Customer>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<Customer | null>;
  setCustomer: React.Dispatch<React.SetStateAction<Customer | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AUTH_LOGOUT_EVENT = 'cinevault:logout';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { showToast } = useToast();

  const refreshAuth = useCallback(async (): Promise<Customer | null> => {
    try {
      const current = await authService.getCurrentUser();
      setCustomer(current);
      return current;
    } catch {
      setCustomer(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const current = await authService.getCurrentUser();
        if (active) setCustomer(current);
      } catch {
        if (active) setCustomer(null);
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setCustomer((prev) => {
        if (prev) {
          showToast('Your session has expired. Please sign in again.', 'warning');
          window.dispatchEvent(new CustomEvent(AUTH_LOGOUT_EVENT));
        }
        return null;
      });
    });

    return () => {
      registerUnauthorizedHandler(null);
    };
  }, [showToast]);

  const login = useCallback(async (payload: LoginRequest): Promise<Customer> => {
    const user = await authService.login(payload);
    setCustomer(user);
    return user;
  }, []);

  const register = useCallback(async (payload: RegisterRequest): Promise<Customer> => {
    const user = await authService.register(payload);
    setCustomer(user);
    return user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.logout();
    } finally {
      setCustomer(null);
      window.dispatchEvent(new CustomEvent(AUTH_LOGOUT_EVENT));
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        customer,
        isAuthenticated: Boolean(customer),
        isLoading,
        login,
        register,
        logout,
        refreshAuth,
        setCustomer,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
