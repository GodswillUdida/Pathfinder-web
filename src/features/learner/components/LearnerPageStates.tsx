import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";

export function LearnerLoading({ rows = 3 }: { rows?: number }) {
  return <div className="mx-auto max-w-6xl animate-pulse space-y-6 py-4" aria-busy="true" aria-label="Loading">
    <div><div className="h-3 w-24 rounded bg-secondary" /><div className="mt-3 h-9 w-72 max-w-full rounded-lg bg-secondary" /><div className="mt-3 h-4 w-96 max-w-full rounded bg-secondary" /></div>
    <div className="space-y-3">{Array.from({ length: rows }, (_, i) => <div key={i} className="h-24 rounded-xl border border-border bg-card" />)}</div>
  </div>;
}

export function LearnerError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return <div className="mx-auto max-w-xl py-20 text-center">
    <h1 className="font-display text-title font-semibold tracking-tight">{title}</h1>
    <p className="mt-3 text-sm leading-6 text-muted-foreground">Check your connection and try again. Your account data has not been changed.</p>
    <Button className="mt-6" onClick={onRetry}><RefreshCw className="size-4" /> Try again</Button>
  </div>;
}

export function LearnerEmpty({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="flex min-h-72 flex-col items-center justify-center border-y border-border px-6 py-14 text-center">
    {eyebrow ? <p className="pf-eyebrow">{eyebrow}</p> : null}
    <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">{title}</h2>
    <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
    {action ? <div className="mt-5">{action}</div> : null}
  </div>;
}

export function PageIntro({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <header className="flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
    <div><p className="pf-eyebrow">{eyebrow}</p><h1 className="mt-2 font-display text-display font-semibold tracking-tight">{title}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p></div>
    {action ? <div className="shrink-0">{action}</div> : null}
  </header>;
}
