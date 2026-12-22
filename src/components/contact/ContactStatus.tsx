// src/components/contact/ContactStatus.tsx
"use client";

import { useSyncExternalStore } from "react";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui cpoy 1/badge";
import {
  HOURS,
  fmtDuration,
  fmtHour,
  getOfficeStatus,
  type OfficeStatus,
} from "@/lib/contact";
import { cn } from "@/lib/utils";

/* Re-evaluates every 30 s. The snapshot is the current minute (a stable number),
   and the server snapshot is null so SSR never disagrees with the client. */
const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
};
const getMinute = (): number | null => Math.floor(Date.now() / 60_000);
const getServerMinute = (): number | null => null;

export function useOfficeStatus(): OfficeStatus | null {
  const minute = useSyncExternalStore<number | null>(
    subscribe,
    getMinute,
    getServerMinute,
  );
  return minute === null ? null : getOfficeStatus(new Date(minute * 60_000));
}

export function statusLine(s: OfficeStatus): string {
  return s.open
    ? `Closes in ${fmtDuration(s.closesInMin)} (${fmtHour(s.closeHour)})`
    : `Opens ${s.opensDay} at ${fmtHour(s.opensHour)}`;
}

/* -------------------------------------------------------------------------- */

export function StatusPill({ className }: { className?: string }) {
  const status = useOfficeStatus();

  if (!status) {
    return (
      <span
        aria-hidden
        className={cn("inline-block h-9 w-64 animate-pulse rounded-full bg-secondary", className)}
      />
    );
  }

  return (
    <p
      role="status"
      className={cn(
        "inline-flex items-center gap-2.5 rounded-full border border-border bg-card/60 py-2 pr-4 pl-3 text-sm font-semibold text-foreground backdrop-blur",
        className,
      )}
    >
      <span className="relative grid size-2.5 place-items-center" aria-hidden>
        {status.open && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
        )}
        <span
          className={cn(
            "relative inline-flex size-2.5 rounded-full",
            status.open ? "bg-success" : "bg-muted-foreground",
          )}
        />
      </span>
      <span>{status.open ? "We're open now" : "We're currently closed"}</span>
      <span className="hidden font-medium text-muted-foreground sm:inline">
        · {statusLine(status)}
      </span>
    </p>
  );
}

/* -------------------------------------------------------------------------- */

export function HoursCard() {
  const status = useOfficeStatus();

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-display text-[15px] font-semibold tracking-tight text-foreground">
          <Clock className="size-4 text-muted-foreground" aria-hidden />
          Office hours
        </h3>
        <span className="text-xs text-muted-foreground">Lagos time (WAT)</span>
      </div>

      <ul className="space-y-1.5">
        {HOURS.map((g) => {
          const today = status?.todayId === g.id;
          return (
            <li
              key={g.id}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors",
                today ? "bg-accent text-accent-foreground" : "text-muted-foreground",
              )}
            >
              <span className="flex items-center gap-2">
                {g.label}
                {today && (
                  <Badge variant="secondary" className="rounded-full px-2 py-0 text-[10px] font-bold tracking-wider uppercase">
                    Today
                  </Badge>
                )}
              </span>
              <span className={cn("font-semibold tabular-nums", today && "text-foreground")}>
                {fmtHour(g.open)} – {fmtHour(g.close)}
              </span>
            </li>
          );
        })}
      </ul>

      {status && (
        <p className="mt-3 px-3 text-xs text-muted-foreground">{statusLine(status)}</p>
      )}
    </div>
  );
}
