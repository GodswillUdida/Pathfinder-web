// src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { ReactQueryProvider } from "@/providers/ReactQueryProvider";
import { AuthProvider } from "@/context/AuthContext";
// import { ThemeScript } from "@/components/theme/ThemeScript";
import { PfToaster } from "@/components/feedback/PfToaster";

// Variable names MUST match globals.css (--font-inter / --font-poppins)
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://pathfinder.ng"),
  title: {
    default: "Pathfinder — Master Your Certification Path",
    template: "%s · Pathfinder",
  },
  description:
    "Structured certification pathways, live cohort learning, and real community for serious professionals.",
  icons: {
    icon: "/AP-Logo-5-1.svg",
    apple: "/AP-Logo-5-1.svg",
    shortcut: "/AP-Logo-5-1.svg",
  },
};

// No maximumScale / userScalable: pinch-zoom must stay enabled (WCAG 1.4.4)
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafbff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1e3a" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${poppins.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* <ThemeScript /> */}
      </head>
      <body className="flex min-h-dvh flex-col bg-background text-foreground">
        <ReactQueryProvider>
          <AuthProvider>
            {children}
            {/* Inside AuthProvider so session-expiry toasts know who was signed in */}
            <PfToaster />
          </AuthProvider>
        </ReactQueryProvider>
      </body>
    </html>
  );
}