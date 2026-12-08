// src/components/auth/AuthUIContext.tsx
"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

interface AuthUIContextValue {
  hasError: boolean;
  setHasError: (v: boolean) => void;
}

const AuthUIContext = createContext<AuthUIContextValue | null>(null);

export function AuthUIProvider({ children }: { children: ReactNode }) {
  const [hasError, setHasError] = useState(false);
  return (
    <AuthUIContext.Provider value={{ hasError, setHasError }}>
      {children}
    </AuthUIContext.Provider>
  );
}

export function useAuthUI() {
  const ctx = useContext(AuthUIContext);
  if (!ctx) return { hasError: false, setHasError: () => {} };
  return ctx;
}