import { Suspense, type ReactNode } from "react";
import { ShellGate } from "@/components/shell/ShellGate";
import { ShellSkeleton } from "@/components/shell/AppShell";

export default function SupportLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <ShellGate workspace="support">{children}</ShellGate>
    </Suspense>
  );
}
