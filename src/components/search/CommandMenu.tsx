// src/components/search/CommandMenu.tsx
"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  CornerDownLeft,
  FileText,
  GraduationCap,
  History,
  LayoutDashboard,
  LogIn,
  Moon,
  Search,
  SearchX,
  ShoppingCart,
  Sun,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { useAuth } from "@/context/AuthContext";
import { useAppearance } from "@/hooks/use-appearance";
import { useModalDialog } from "@/hooks/use-modal-dialog";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Types & constants                                                         */
/* -------------------------------------------------------------------------- */

type Scope = "all" | "courses" | "cohorts" | "programs";
type HitType = "course" | "cohort" | "program";

/**
 * Backend contract:
 *   GET /search?q=<term>&limit=8[&type=course|cohort|program]
 *   → ApiResponse<SearchHit[]>
 */
interface SearchHit {
  id: string;
  type: HitType;
  title: string;
  subtitle?: string;
  href: string;
  meta?: string;
}

interface Item {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  icon: ReactNode;
  run: () => void;
  href?: string;
  keywords?: string;
  /** Keep the palette open after selecting (e.g. recent-search chips). */
  keepOpen?: boolean;
}

interface Section {
  label: string;
  items: Item[];
  start: number;
}

const SCOPES: { id: Scope; label: string }[] = [
  { id: "all", label: "All" },
  { id: "programs", label: "Programs" },
  { id: "courses", label: "Courses" },
  { id: "cohorts", label: "Cohorts" },
];

const TYPE_META: Record<HitType, { label: string; icon: ReactNode }> = {
  program: { label: "Programs", icon: <GraduationCap className="size-4" /> },
  course: { label: "Courses", icon: <BookOpen className="size-4" /> },
  cohort: { label: "Cohorts", icon: <Users className="size-4" /> },
};
const TYPE_ORDER: HitType[] = ["program", "course", "cohort"];

const SUGGESTIONS = ["ICAN", "ACCA", "ATS", "CITN", "CIMA", "Taxation"];
const RECENT_KEY = "pf:recent-searches";
const MIN_CHARS = 2;

/* -------------------------------------------------------------------------- */
/*  Small helpers                                                             */
/* -------------------------------------------------------------------------- */

const noopSubscribe = () => () => {};

/** "⌘" on Apple devices, "Ctrl" elsewhere. SSR-safe (no hydration mismatch). */
export function useIsMac(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => /Mac|iPhone|iPad/i.test(navigator.userAgent),
    () => false,
  );
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function loadRecent(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string").slice(0, 5)
      : [];
  } catch {
    return [];
  }
}

function saveRecent(term: string) {
  try {
    const next = [term, ...loadRecent().filter((r) => r !== term)].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: recents are a nicety, not a requirement */
  }
}

function isTypingTarget(t: EventTarget | null): boolean {
  return (
    t instanceof HTMLElement &&
    (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
  );
}

async function searchCatalog(
  q: string,
  scope: Scope,
  signal: AbortSignal,
): Promise<SearchHit[]> {
  const params = new URLSearchParams({ q, limit: "8" });
  if (scope !== "all") params.set("type", scope.slice(0, -1)); // courses → course
  const res = await apiClient.get<SearchHit[]>(`/search?${params}`, { signal });
  return res.data ?? [];
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (q.length < MIN_CHARS) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="bg-transparent font-bold text-primary">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

const kbd =
  "inline-flex h-5 items-center rounded border border-border bg-secondary px-1.5 font-mono text-[10.5px] text-muted-foreground";

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const router = useRouter();
  const user = useAuth()?.user ?? null;
  const { resolved, toggleMode } = useAppearance();
  const isMac = useIsMac();

  const uid = useId();
  const listId = `${uid}-list`;
  const optId = (i: number) => `${uid}-opt-${i}`;
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);

  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  const { ref, dialogProps } = useModalDialog(open, close);

  /* Fresh state every time the palette opens */
  useEffect(() => {
    if (!open) return;
    // Reset transient palette state when the externally controlled dialog opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery("");
    setScope("all");
    setActive(0);
    setRecent(loadRecent());
  }, [open]);

  /* Global shortcuts: ⌘K / Ctrl+K toggles, "/" opens (when not typing) */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "/" && !open && !isTypingTarget(e.target)) {
        e.preventDefault();
        onOpenChange(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  /* ----------------------------- remote search ----------------------------- */

  const q = query.trim();
  const debounced = useDebounced(q, 180);

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["search", debounced, scope],
    queryFn: ({ signal }) => searchCatalog(debounced, scope, signal),
    enabled: open && debounced.length >= MIN_CHARS,
    staleTime: 60_000,
    placeholderData: keepPreviousData, // no flicker while typing
    retry: false,
  });

  const showHits = q.length >= MIN_CHARS;
  const hits = useMemo(() => (showHits ? (data ?? []) : []), [showHits, data]);

  /* ------------------------------ local commands --------------------------- */

  const commands = useMemo<Item[]>(() => {
    const link = (
      id: string,
      title: string,
      icon: ReactNode,
      href: string,
      keywords = "",
    ): Item => ({
      id,
      title,
      icon,
      href,
      keywords,
      run: () => router.push(href),
    });

    const isStaff = user?.role === "admin" || user?.role === "superadmin";
    const list: Item[] = [
      user
        ? link(
            "cmd-dashboard",
            isStaff ? "Go to admin" : "Go to dashboard",
            <LayoutDashboard className="size-4" />,
            isStaff ? "/admin" : "/dashboard",
            "home my courses",
          )
        : link(
            "cmd-login",
            "Sign in",
            <LogIn className="size-4" />,
            "/login",
            "log in account",
          ),
      link(
        "cmd-apply",
        "Apply now",
        <FileText className="size-4" />,
        "/apply",
        "application enrol register",
      ),
      link(
        "cmd-programs",
        "Browse programs",
        <GraduationCap className="size-4" />,
        "/programs",
        "certification ican acca ats cima citn",
      ),
      link("cmd-courses", "Browse courses", <BookOpen className="size-4" />, "/courses"),
      link("cmd-cohorts", "Browse cohorts", <Users className="size-4" />, "/cohorts", "live classes"),
      link("cmd-cart", "Open cart", <ShoppingCart className="size-4" />, "/cart", "checkout basket"),
      {
        id: "cmd-theme",
        title: resolved === "dark" ? "Switch to light mode" : "Switch to dark mode",
        icon:
          resolved === "dark" ? (
            <Sun className="size-4" />
          ) : (
            <Moon className="size-4" />
          ),
        keywords: "theme appearance dark light night day",
        run: toggleMode,
      },
    ];
    return list;
  }, [router, user, resolved, toggleMode]);

  /* ------------------------------- sections -------------------------------- */

  const sections = useMemo<Section[]>(() => {
    const out: Omit<Section, "start">[] = [];

    if (!q) {
      if (recent.length) {
        out.push({
          label: "Recent",
          items: recent.map((r) => ({
            id: `recent:${r}`,
            title: r,
            icon: <History className="size-4" />,
            keepOpen: true,
            run: () => {
              setQuery(r);
              setActive(0);
              inputRef.current?.focus();
            },
          })),
        });
      }
      out.push({ label: "Quick actions", items: commands });
    } else {
      if (showHits) {
        for (const type of TYPE_ORDER) {
          const group = hits.filter((h) => h.type === type);
          if (!group.length) continue;
          out.push({
            label: TYPE_META[type].label,
            items: group.map((h) => ({
              id: `hit:${h.type}:${h.id}`,
              title: h.title,
              subtitle: h.subtitle,
              meta: h.meta,
              href: h.href,
              icon: TYPE_META[h.type].icon,
              run: () => {
                saveRecent(q);
                router.push(h.href);
              },
            })),
          });
        }
      }
      if (scope === "all") {
        const needle = q.toLowerCase();
        const matched = commands.filter((c) =>
          `${c.title} ${c.keywords ?? ""}`.toLowerCase().includes(needle),
        );
        if (matched.length) out.push({ label: "Actions", items: matched });
      }
    }

    let start = 0;
    return out.map((s) => {
      const withStart = { ...s, start };
      start += s.items.length;
      return withStart;
    });
  }, [q, recent, commands, showHits, hits, scope, router]);

  const flat = useMemo(() => sections.flatMap((s) => s.items), [sections]);
  const safeActive = flat.length ? Math.min(active, flat.length - 1) : 0;

  /* Keep highlighted row visible + warm its route */
  useEffect(() => {
    if (!open || !flat.length) return;
    document
      .getElementById(optId(safeActive))
      ?.scrollIntoView({ block: "nearest" });
    const href = flat[safeActive]?.href;
    if (href) router.prefetch(href);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeActive, flat, open, router]);

  const select = useCallback(
    (item: Item) => {
      item.run();
      if (!item.keepOpen) close();
    },
    [close],
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return; // IME composition (e.g. CJK input)
    if (e.key === "ArrowDown" && flat.length) {
      e.preventDefault();
      setActive((i) => (Math.min(i, flat.length - 1) + 1) % flat.length);
    } else if (e.key === "ArrowUp" && flat.length) {
      e.preventDefault();
      setActive(
        (i) => (Math.min(i, flat.length - 1) - 1 + flat.length) % flat.length,
      );
    } else if (e.key === "Enter" && flat[safeActive]) {
      e.preventDefault();
      select(flat[safeActive]);
    }
  };

  /* -------------------------------- states --------------------------------- */

  const showSkeleton = showHits && isFetching && !data && !flat.length;
  const showError = showHits && isError && !isFetching && !hits.length;
  const showEmpty = !!q && !flat.length && !isFetching && !showError;

  const status = !q
    ? ""
    : showSkeleton
      ? "Searching"
      : `${flat.length} result${flat.length === 1 ? "" : "s"}`;

  /* --------------------------------- render -------------------------------- */

  return (
    <dialog
      ref={ref}
      {...dialogProps}
      aria-label="Search Pathfinder"
      className="pf-dialog pf-dialog--palette"
    >
      <div className="relative overflow-hidden rounded-2xl border border-border bg-popover/95 text-popover-foreground shadow-2xl shadow-brand-navy/25 backdrop-blur-xl">
        {/* Network activity hairline */}
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 bg-primary transition-opacity duration-300",
            isFetching && showHits ? "animate-pulse opacity-100" : "opacity-0",
          )}
        />

        {/* Input */}
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded={flat.length > 0}
            aria-controls={flat.length ? listId : undefined}
            aria-activedescendant={flat.length ? optId(safeActive) : undefined}
            aria-autocomplete="list"
            aria-label="Search courses, cohorts and programs"
            placeholder="Search programs, courses, cohorts…"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-[15px]"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                setActive(0);
                inputRef.current?.focus();
              }}
              className="grid size-7 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={close}
                className="rounded-lg px-2 py-1 text-sm font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
              >
                Cancel
              </button>
              <kbd className={cn(kbd, "hidden sm:inline-flex")}>esc</kbd>
            </>
          )}
        </div>

        {/* Scope */}
        <div
          role="group"
          aria-label="Search scope"
          className="flex gap-1 overflow-x-auto border-b border-border px-3 py-2"
        >
          {SCOPES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={scope === s.id}
              onClick={() => {
                setScope(s.id);
                setActive(0);
                inputRef.current?.focus();
              }}
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold tracking-tight transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                scope === s.id
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="max-h-[min(26rem,55dvh)] overflow-y-auto overscroll-contain p-2">
          {showSkeleton ? (
            <div className="space-y-1.5 p-1" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 px-2 py-1.5">
                  <div className="size-9 animate-pulse rounded-lg bg-secondary" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-2/5 animate-pulse rounded bg-secondary" />
                    <div className="h-2.5 w-3/5 animate-pulse rounded bg-secondary/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : showError ? (
            <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
              <TriangleAlert className="size-7 text-warning" aria-hidden />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Search is unavailable right now
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Check your connection and try again.
                </p>
              </div>
              <button
                type="button"
                onClick={() => refetch()}
                className="rounded-lg border border-border bg-card px-3 py-1.5 text-[13px] font-semibold transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Retry
              </button>
            </div>
          ) : showEmpty ? (
            <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
              <SearchX className="size-7 text-muted-foreground/50" aria-hidden />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  No results for “{q}”
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Try a certification name or switch scope.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setQuery(s);
                      setScope("all");
                      setActive(0);
                      inputRef.current?.focus();
                    }}
                    className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <ul id={listId} role="listbox" aria-label="Results">
              {sections.map((section) => (
                <li key={section.label} role="presentation" className="pb-1">
                  <p
                    aria-hidden
                    className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    {section.label}
                  </p>
                  <ul role="group" aria-label={section.label}>
                    {section.items.map((item, j) => {
                      const i = section.start + j;
                      const isActive = i === safeActive;
                      return (
                        <li
                          key={item.id}
                          id={optId(i)}
                          role="option"
                          aria-selected={isActive}
                          onPointerMove={() => !isActive && setActive(i)}
                          onClick={() => select(item)}
                          className={cn(
                            "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                            isActive
                              ? "bg-accent text-accent-foreground"
                              : "text-foreground",
                          )}
                        >
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground">
                            {item.icon}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-semibold tracking-tight">
                              <Highlight text={item.title} query={q} />
                            </span>
                            {item.subtitle && (
                              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                                {item.subtitle}
                              </span>
                            )}
                          </span>
                          {item.meta && (
                            <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                              {item.meta}
                            </span>
                          )}
                          {isActive && (
                            <ArrowRight
                              className="size-4 shrink-0 opacity-60"
                              aria-hidden
                            />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer hints (hidden on touch-sized screens) */}
        <div className="hidden items-center justify-between border-t border-border px-4 py-2.5 text-[11px] text-muted-foreground sm:flex">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <kbd className={kbd}>↑↓</kbd> navigate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className={kbd}>
                <CornerDownLeft className="size-3" aria-hidden />
              </kbd>
              open
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5">
            <kbd className={kbd}>{isMac ? "⌘ K" : "Ctrl K"}</kbd> toggle
          </span>
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {status}
        </p>
      </div>
    </dialog>
  );
}