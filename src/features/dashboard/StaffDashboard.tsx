"use client";
// src/features/dashboard/StaffDashboard.tsx — shared by admin + instructor.
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarClock,
  CreditCard,
  FolderKanban,
  GraduationCap,
  Layers,
  Library,
  Megaphone,
  MessagesSquare,
  Plug,
  RefreshCw,
  ShieldCheck,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { fetchStaffSummary, type StaffScope, type SummaryMetric } from "./api";
import { ActionTile, PageHeader, Panel, Reveal, Stat } from "./parts";

interface Config {
  eyebrow: string;
  title: string;
  description: string;
  /** Labels shown even before the API answers, so the layout never jumps. */
  metrics: readonly {
    key: string;
    label: string;
    format?: SummaryMetric["format"];
  }[];
  actions: readonly {
    href: string;
    label: string;
    hint: string;
    icon: LucideIcon;
    ready?: boolean;
  }[];
}

const CONFIG: Record<StaffScope, Config> = {
  admin: {
    eyebrow: "Administration",
    title: "Platform overview",
    description: "Revenue, enrolments and what needs a decision today.",
    metrics: [
      { key: "revenue", label: "Revenue (30d)", format: "currency" },
      { key: "enrollments", label: "New enrolments" },
      { key: "students", label: "Active students" },
      { key: "pendingApplications", label: "Pending applications" },
    ],
    actions: [
      {
        href: "/admin/courses",
        label: "Courses",
        hint: "Build and publish",
        icon: Layers,
        ready: false,
      },
      {
        href: "/admin/programs",
        label: "Programs",
        hint: "Certification routes",
        icon: FolderKanban,
        ready: false,
      },
      {
        href: "/admin/cohorts",
        label: "Cohorts",
        hint: "Batches & seats",
        icon: CalendarClock,
        ready: false,
      },
      {
        href: "/admin/students",
        label: "Students",
        hint: "Profiles & access",
        icon: GraduationCap,
        ready: false,
      },
      {
        href: "/admin/payments",
        label: "Payments",
        hint: "Orders & refunds",
        icon: CreditCard,
        ready: false,
      },
      {
        href: "/admin/promotions",
        label: "Promotions",
        hint: "Campaigns",
        icon: Megaphone,
        ready: false,
      },
    ],
  },
  instructor: {
    eyebrow: "Teaching",
    title: "Your classroom",
    description:
      "Learner progress, upcoming sessions and questions waiting for you.",
    metrics: [
      { key: "activeLearners", label: "Active learners" },
      { key: "courses", label: "Courses taught" },
      { key: "completionRate", label: "Avg. completion", format: "percent" },
      { key: "openQuestions", label: "Open questions" },
    ],
    actions: [
      {
        href: "/instructor/courses",
        label: "My courses",
        hint: "Curriculum",
        icon: Library,
        ready: false,
      },
      {
        href: "/instructor/learners",
        label: "Learners",
        hint: "Progress",
        icon: Users,
        ready: false,
      },
      {
        href: "/instructor/sessions",
        label: "Live sessions",
        hint: "Schedule",
        icon: Video,
        ready: false,
      },
      {
        href: "/instructor/questions",
        label: "Q&A inbox",
        hint: "Reply to learners",
        icon: MessagesSquare,
        ready: false,
      },
    ],
  },
};

function fmt(m: SummaryMetric | undefined, format?: SummaryMetric["format"]) {
  if (!m) return "—";
  const f = m.format ?? format;
  if (f === "currency")
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }).format(m.value);
  if (f === "percent") return `${Math.round(m.value)}%`;
  return new Intl.NumberFormat("en-NG").format(m.value);
}

function fmtDelta(delta: number | undefined) {
  if (delta == null) return undefined;

  const value = new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 1,
    signDisplay: "always",
  }).format(delta);

  return `${value}% vs previous period`;
}

const TONE = {
  warning: "bg-warning",
  info: "bg-info",
  danger: "bg-destructive",
} as const;

export function StaffDashboard({ scope }: { scope: StaffScope }) {
  const cfg = CONFIG[scope];
  const { user } = useAuth();
  const role = normalizeRole(user?.role);
  const q = useQuery({
    queryKey: ["staff-summary", scope],
    queryFn: () => fetchStaffSummary(scope),
    staleTime: 60_000,
    retry: false,
  });

  const byKey = new Map((q.data?.metrics ?? []).map((m) => [m.key, m]));
  const attention = q.data?.attention ?? [];
  const activity = q.data?.activity ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <PageHeader
          eyebrow={cfg.eyebrow}
          title={cfg.title}
          description={cfg.description}
          actions={
            scope === "instructor" && hasAdminPrivileges(role) ? (
              <Link
                href="/admin"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium outline-none transition-all hover:border-ring/50 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
              >
                <ShieldCheck className="size-4" /> Admin
              </Link>
            ) : undefined
          }
        />
      </Reveal>

      {q.isError && (
        <Reveal i={1}>
          <div
            role="status"
            className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/50 px-4 py-3 text-sm"
          >
            <Plug className="size-4 text-muted-foreground" aria-hidden />
            <p className="min-w-0 flex-1 text-muted-foreground">
              Live metrics aren’t connected yet. Figures below stay blank rather
              than guessed.
            </p>
            <button
              onClick={() => void q.refetch()}
              className="inline-flex items-center gap-1.5 rounded-md text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RefreshCw className="size-3.5" /> Retry
            </button>
          </div>
        </Reveal>
      )}

      <Reveal i={2} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cfg.metrics.map((m) => {
          const metric = byKey.get(m.key);

          return (
            <Stat
              key={m.key}
              label={m.label}
              value={fmt(metric, m.format)}
              hint={fmtDelta(metric?.delta)}
              loading={q.isPending}
            />
          );
        })}
      </Reveal>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Reveal i={3}>
          <Panel title="Needs attention" className="h-full">
            {attention.length ? (
              <ul className="divide-y divide-border">
                {attention.map((a) => {
                  const row = (
                    <>
                      <span
                        className={cn(
                          "mt-1.5 size-2 shrink-0 rounded-full",
                          TONE[a.tone ?? "info"],
                        )}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">
                          {a.title}
                        </span>
                        {a.detail && (
                          <span className="block text-xs text-muted-foreground">
                            {a.detail}
                          </span>
                        )}
                      </span>
                    </>
                  );
                  return (
                    <li key={a.id}>
                      {a.href ? (
                        <Link
                          href={a.href}
                          className="flex gap-3 rounded-lg py-3 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {row}
                        </Link>
                      ) : (
                        <div className="flex gap-3 py-3">{row}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="grid place-items-center py-10 text-center">
                <AlertTriangle
                  className="size-5 text-muted-foreground"
                  aria-hidden
                />
                <p className="mt-3 text-sm font-medium">
                  {q.isPending
                    ? "Loading…"
                    : q.isError
                      ? "Nothing to show yet"
                      : "You’re all caught up"}
                </p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  Refund requests, unpublished drafts and unanswered questions
                  surface here.
                </p>
              </div>
            )}
          </Panel>
        </Reveal>

        <Reveal i={4}>
          <Panel title="Recent activity" className="h-full">
            {activity.length ? (
              <ol className="relative space-y-4 border-l border-border pl-4">
                {activity.slice(0, 6).map((a) => (
                  <li key={a.id} className="relative">
                    <span
                      className="absolute -left-[1.3rem] top-1.5 size-2 rounded-full bg-primary"
                      aria-hidden
                    />
                    <p className="text-sm">
                      {a.href ? (
                        <Link
                          href={a.href}
                          className="hover:text-primary hover:underline"
                        >
                          {a.text}
                        </Link>
                      ) : (
                        a.text
                      )}
                    </p>
                    <time
                      dateTime={a.at}
                      className="text-xs text-muted-foreground"
                    >
                      {new Date(a.at).toLocaleString("en-NG", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </time>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {q.isPending ? "Loading…" : "No activity to show yet."}
              </p>
            )}
          </Panel>
        </Reveal>
      </div>

      <Reveal i={5}>
        <h2 className="mb-3 font-display text-base font-semibold tracking-tight">
          Jump to
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {cfg.actions.map((a) => (
            <ActionTile key={a.href} {...a} />
          ))}
        </div>
      </Reveal>
    </div>
  );
}
