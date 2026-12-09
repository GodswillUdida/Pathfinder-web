import { Suspense, type ReactNode } from "react";
import { ShellGate } from "@/components/shell/ShellGate";
import { ShellSkeleton } from "@/components/shell/AppShell";

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <ShellGate workspace="student">{children}</ShellGate>
    </Suspense>
  );
}
