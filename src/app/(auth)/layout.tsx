

// (auth)/layout.tsx
import { Metadata } from "next";
import { ReactNode } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthUIProvider } from "@/components/auth/AuthUIContext";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayoutPage({ children }: { children: ReactNode }) {
  return (
    <AuthUIProvider> 
    <AuthShell>
      {children}
    </AuthShell>
    </AuthUIProvider>
  );
}