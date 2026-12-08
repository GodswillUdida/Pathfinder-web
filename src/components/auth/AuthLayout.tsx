

// components/auth/AuthLayout.tsx
import { ReactNode } from "react";
import Footer from "../layout/Footer";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      {children}
      <Footer />
    </div>
  );
}
