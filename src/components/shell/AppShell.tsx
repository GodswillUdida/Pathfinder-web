"use client";
// src/components/shell/AppShell.tsx
// One shell for all three workspaces. Layout = sidebar rail + content column.
// Colours come only from globals.css tokens (sidebar-*, brand-*, border, ring).

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowLeftRight,
  Check,
  ChevronsUpDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { AppearanceMenu } from "@/components/theme/AppearanceMenu";
import { CommandMenu, useIsMac } from "@/components/search/CommandMenu";
import type { Role } from "@/types/domain";
import {
  WORKSPACE_HOME,
  WORKSPACE_META,
  hasAdminPrivileges,
  rememberWorkspace,
  workspacesFor,
  type Workspace,
} from "@/lib/roles";
import { isActive, navFor, type NavItem } from "./nav";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: Role;
}

/* ------------------------------ small helpers ------------------------------ */

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "P"
  );
}

function useDismiss(
  ref: React.RefObject<HTMLElement | null>,
  open: boolean,
  close: () => void,
) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, ref]);
}

/* Collapsed state lives in localStorage, read through useSyncExternalStore so
   SSR renders expanded and the client reconciles without a hydration warning. */
const COLLAPSE_KEY = "pf:sidebar-collapsed";
const subscribers = new Set<() => void>();
const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
};
function useCollapsed() {
  const collapsed = useSyncExternalStore(
    (cb) => {
      subscribers.add(cb);
      return () => subscribers.delete(cb);
    },
    readCollapsed,
    () => false,
  );
  const toggle = useCallback(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, readCollapsed() ? "0" : "1");
    } catch {
      /* private mode */
    }
    subscribers.forEach((cb) => cb());
  }, []);
  return [collapsed, toggle] as const;
}

/* --------------------------------- logo ----------------------------------- */

function Brand({
  collapsed,
  workspace,
}: {
  collapsed: boolean;
  workspace: Workspace;
}) {
  return (
    <Link
      href={WORKSPACE_HOME[workspace]}
      aria-label="Pathfinder home"
      className="flex h-10 items-center gap-2.5 rounded-lg px-1 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
    >
      <Image
        src="/AP-Logo-5-1.svg"
        alt=""
        width={32}
        height={32}
        className="size-8 shrink-0"
        priority
      />
      {!collapsed && (
        <span className="font-display text-[0.95rem] font-semibold tracking-tight text-sidebar-foreground">
          Pathfinder
        </span>
      )}
    </Link>
  );
}

/* ---------------------------- workspace switcher --------------------------- */

function WorkspaceSwitcher({
  role,
  workspace,
  collapsed,
}: {
  role: Role;
  workspace: Workspace;
  collapsed: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const options = workspacesFor(role);
  const meta = WORKSPACE_META[workspace];
  const switchable = options.length > 1;

  const go = (ws: Workspace) => {
    close();
    if (ws === workspace) return;
    rememberWorkspace(ws);
    router.push(WORKSPACE_HOME[ws]);
  };

  const face = (
    <>
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
        <ArrowLeftRight className="size-4" aria-hidden />
      </span>
      {!collapsed && (
        <span className="min-w-0 flex-1 text-left">
          <span className="block truncate text-sm font-semibold text-sidebar-foreground">
            {meta.label}
          </span>
          <span className="block truncate text-xs text-sidebar-foreground/60">
            {meta.blurb}
          </span>
        </span>
      )}
      {!collapsed && switchable && (
        <ChevronsUpDown
          className="size-4 shrink-0 text-sidebar-foreground/50"
          aria-hidden
        />
      )}
    </>
  );

  const shell =
    "flex w-full items-center gap-2.5 rounded-xl border border-sidebar-border bg-sidebar p-2 outline-none";

  if (!switchable) return <div className={shell}>{face}</div>;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Workspace: ${meta.label}. Switch workspace`}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          shell,
          "transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        )}
      >
        {face}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 520, damping: 34 }}
            className="absolute inset-x-0 top-[calc(100%+0.4rem)] z-50 min-w-60 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
          >
            <p className="px-2.5 pb-1 pt-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Switch workspace
            </p>
            {options.map((ws) => (
              <button
                key={ws}
                role="menuitemradio"
                aria-checked={ws === workspace}
                onClick={() => go(ws)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left outline-none transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">
                    {WORKSPACE_META[ws].label}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {WORKSPACE_META[ws].blurb}
                  </span>
                </span>
                {ws === workspace && (
                  <Check className="size-4 text-primary" aria-hidden />
                )}
              </button>
            ))}
            {hasAdminPrivileges(role) && (
              <p className="mt-1 flex items-center gap-1.5 border-t border-border px-2.5 pt-2 text-xs text-muted-foreground">
                <ShieldCheck className="size-3.5 text-success" aria-hidden />
                Admin privileges stay active in every workspace.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------- nav link --------------------------------- */

function NavLink({
  item,
  active,
  collapsed,
  onNavigate,
  layoutKey,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
  layoutKey: string;
}) {
  const reduce = useReducedMotion();
  const Icon = item.icon;
  const base =
    "relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring";

  const content = (
    <>
      {active && (
        <motion.span
          layoutId={layoutKey}
          aria-hidden
          className="absolute inset-0 rounded-lg bg-sidebar-accent"
          transition={
            reduce
              ? { duration: 0 }
              : { type: "spring", stiffness: 480, damping: 38 }
          }
        />
      )}
      {active && (
        <span
          aria-hidden
          className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-sidebar-primary"
        />
      )}
      <Icon
        className={cn(
          "relative size-[1.15rem] shrink-0",
          active && "text-sidebar-primary",
        )}
        aria-hidden
      />
      {!collapsed && (
        <span className="relative flex-1 truncate">{item.label}</span>
      )}
      {!collapsed && !item.ready && (
        <span className="relative rounded-full border border-sidebar-border px-1.5 py-px text-[0.62rem] font-semibold uppercase tracking-wide text-sidebar-foreground/55">
          Soon
        </span>
      )}
    </>
  );

  if (!item.ready) {
    return (
      <span
        aria-disabled="true"
        title={collapsed ? `${item.label} (coming soon)` : "Coming soon"}
        className={cn(base, "cursor-not-allowed text-sidebar-foreground/45")}
      >
        {content}
      </span>
    );
  }
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      title={collapsed ? item.label : undefined}
      className={cn(
        base,
        active
          ? "text-sidebar-accent-foreground"
          : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground active:scale-[0.985]",
      )}
    >
      {content}
    </Link>
  );
}

/* ------------------------------- user card -------------------------------- */

function UserCard({
  user,
  collapsed,
}: {
  user: ShellUser;
  collapsed: boolean;
}) {
  const { logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const signOut = async () => {
    close();
    await logout();
    router.replace("/login");
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        aria-label={
          collapsed ? `Open account menu for ${user.name}` : undefined
        }
        className={cn(
          "flex w-full items-center gap-2.5 rounded-xl border border-sidebar-border bg-sidebar p-2.5 text-left outline-none transition-colors hover:border-sidebar-ring/50 hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          collapsed && "justify-center px-2",
        )}
      >
        <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-sidebar-primary text-xs font-semibold text-sidebar-primary-foreground">
          {user.avatar ? (
            <Image
              src={user.avatar}
              alt=""
              fill
              sizes="36px"
              unoptimized
              className="object-cover"
            />
          ) : (
            initials(user.name)
          )}
        </span>
        {!collapsed && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-sidebar-foreground">
              {user.name}
            </span>
            <span className="block truncate text-xs text-sidebar-foreground/60">
              {user.email}
            </span>
          </span>
        )}
        {!collapsed && (
          <ChevronsUpDown
            className="size-4 shrink-0 text-sidebar-foreground/45"
            aria-hidden
          />
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.14 }}
            className="absolute bottom-[calc(100%+0.4rem)] left-0 z-50 w-64 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
          >
            <div className="px-2.5 py-2">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
            <button
              role="menuitem"
              onClick={signOut}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-destructive outline-none transition-colors hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------- sidebar --------------------------------- */

function SidebarBody({
  user,
  workspace,
  collapsed,
  onNavigate,
}: {
  user: ShellUser;
  workspace: Workspace;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const groups = navFor(workspace, user.role);
  const layoutKey = `nav-active-${onNavigate ? "m" : "d"}`;

  return (
    <div className="flex h-full flex-col gap-4 p-3">
      <Brand collapsed={collapsed} workspace={workspace} />
      <WorkspaceSwitcher
        role={user.role}
        workspace={workspace}
        collapsed={collapsed}
      />

      <nav
        aria-label={`${WORKSPACE_META[workspace].label} navigation`}
        className="-mx-1 flex-1 space-y-5 overflow-y-auto px-1"
      >
        <LayoutGroup id={layoutKey}>
          {groups.map((g, i) => (
            <div key={g.label ?? i}>
              {g.label && !collapsed && (
                <p className="px-3 pb-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-sidebar-foreground/45">
                  {g.label}
                </p>
              )}
              <ul className="space-y-0.5">
                {g.items.map((item) => (
                  <li key={item.href}>
                    <NavLink
                      item={item}
                      active={isActive(item, pathname)}
                      collapsed={collapsed}
                      onNavigate={onNavigate}
                      layoutKey={layoutKey}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </LayoutGroup>

        {/* Superadmin teaching: admin tools are one click away, never lost. */}
        {workspace === "instructor" && hasAdminPrivileges(user.role) && (
          <div>
            {!collapsed && (
              <p className="px-3 pb-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-sidebar-foreground/45">
                Admin tools
              </p>
            )}
            <NavLink
              item={{
                label: "Back to administration",
                href: "/admin",
                icon: ShieldCheck,
                ready: true,
                exact: true,
              }}
              active={false}
              collapsed={collapsed}
              onNavigate={onNavigate}
              layoutKey={layoutKey + "-admin"}
            />
          </div>
        )}
      </nav>

      <div className="border-t border-sidebar-border pt-3">
        <UserCard user={user} collapsed={collapsed} />
      </div>
    </div>
  );
}

/* --------------------------------- shell ---------------------------------- */

export function AppShell({
  user,
  workspace,
  children,
}: {
  user: ShellUser;
  workspace: Workspace;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const isMac = useIsMac();
  const [collapsed, toggleCollapsed] = useCollapsed();
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Close the drawer on navigation (state reset keyed to the path).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setDrawer(false);
  }

  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    drawerRef.current?.querySelector<HTMLElement>("a,button")?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [drawer]);

  const groups = navFor(workspace, user.role);
  const current = groups
    .flatMap((g) => g.items)
    .find((i) => isActive(i, pathname));
  const teachingAsAdmin =
    workspace === "instructor" && hasAdminPrivileges(user.role);

  return (
    <div
      className="min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[var(--pf-sb)_minmax(0,1fr)] lg:transition-[grid-template-columns] lg:duration-300"
      style={{
        ["--pf-sb" as string]: collapsed
          ? "4.75rem"
          : "clamp(15.5rem, 18vw, 17.5rem)",
      }}
    >
      <a
        href="#main"
        className="sr-only z-[100] rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>

      {/* Desktop rail */}
      <aside
        className="sticky top-0 hidden h-dvh border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:block"
        style={{ contain: "layout" }}
      >
        <SidebarBody user={user} workspace={workspace} collapsed={collapsed} />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-foreground/40 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.div
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              className="absolute inset-y-0 left-0 w-[min(20rem,88vw)] border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-2xl"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 420, damping: 40 }
              }
            >
              <button
                onClick={() => setDrawer(false)}
                aria-label="Close navigation"
                className="absolute right-3 top-4 z-10 grid size-8 place-items-center rounded-lg text-sidebar-foreground/70 outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              >
                <X className="size-4" />
              </button>
              <SidebarBody
                user={user}
                workspace={workspace}
                collapsed={false}
                onNavigate={() => setDrawer(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div
        className="flex min-h-dvh min-w-0 flex-col"
        style={{ contain: "layout" }}
      >
        {teachingAsAdmin && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-border bg-brand-50 px-4 py-1.5 text-xs text-brand-800 dark:bg-sidebar-accent dark:text-sidebar-accent-foreground"
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck className="size-3.5" aria-hidden /> Teaching view ·
              your admin privileges stay active
            </span>
            <Link
              href="/admin"
              className="font-semibold underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Back to administration
            </Link>
          </div>
        )}

        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/80 px-[clamp(0.75rem,2.5vw,1.75rem)] backdrop-blur-md">
          <button
            onClick={() => setDrawer(true)}
            aria-label="Open navigation"
            className="grid size-9 place-items-center rounded-lg outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
          >
            <Menu className="size-5" />
          </button>
          <button
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            className="hidden size-9 place-items-center rounded-lg outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring lg:grid"
          >
            {collapsed ? (
              <PanelLeftOpen className="size-[1.1rem]" />
            ) : (
              <PanelLeftClose className="size-[1.1rem]" />
            )}
          </button>

          <p className="min-w-0 flex-1 truncate font-display text-sm font-semibold tracking-tight">
            {current?.label ?? WORKSPACE_META[workspace].label}
          </p>

          <button
            onClick={() => setSearch(true)}
            aria-label="Search and commands"
            className="group inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-sm text-muted-foreground outline-none transition-all hover:border-ring/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] sm:w-56"
          >
            <Search className="size-4" aria-hidden />
            <span className="hidden flex-1 text-left sm:inline">Search…</span>
            <kbd className="hidden rounded border border-border px-1.5 py-px font-sans text-[0.68rem] sm:inline">
              {isMac ? "⌘" : "Ctrl"} K
            </kbd>
          </button>
          <AppearanceMenu />
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="flex-1 px-[clamp(1rem,3vw,2.5rem)] py-[clamp(1.25rem,3vw,2.5rem)] outline-none"
        >
          {children}
        </main>
      </div>

      <CommandMenu open={search} onOpenChange={setSearch} />
    </div>
  );
}

export function ShellSkeleton() {
  return (
    <div
      className="min-h-dvh bg-background lg:grid lg:grid-cols-[clamp(15.5rem,18vw,17.5rem)_minmax(0,1fr)]"
      aria-busy="true"
    >
      <div className="hidden border-r border-sidebar-border bg-sidebar p-3 lg:block">
        <div className="h-10 w-36 animate-pulse rounded-lg bg-sidebar-accent" />
        <div className="mt-4 h-14 animate-pulse rounded-xl bg-sidebar-accent" />
        <div className="mt-6 space-y-2">
          {[0, 1, 2, 3, 4].map((k) => (
            <div
              key={k}
              className="h-10 animate-pulse rounded-lg bg-sidebar-accent/70"
            />
          ))}
        </div>
      </div>
      <div>
        <div className="h-14 border-b border-border" />
        <div className="space-y-4 p-8">
          <div className="h-9 w-64 animate-pulse rounded-lg bg-secondary" />
          <div className="h-40 animate-pulse rounded-2xl bg-secondary" />
        </div>
      </div>
    </div>
  );
}
