  // src/components/layout/PublicNavbar.tsx
  "use client";

  import {
    useCallback,
    useEffect,
    useState,
    useSyncExternalStore,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
  } from "react";
  import Image from "next/image";
  import Link from "next/link";
  import { usePathname } from "next/navigation";
  import {
    LayoutGroup,
    motion,
    useMotionValueEvent,
    useReducedMotion,
    useScroll,
    useSpring,
  } from "framer-motion";
  import { ArrowRight, Flag, Menu, Search, ShoppingCart, Sparkles, X } from "lucide-react";
  import { cn } from "@/lib/utils";
  import { useOptionalAuth } from "@/context/AuthContext";
  import { useCart, useCartHasHydrated } from "@/store/cart.store";
  import { useAppearance } from "@/hooks/use-appearance";
  import { useModalDialog } from "@/hooks/use-modal-dialog";
  import { CommandMenu, useIsMac } from "@/components/search/CommandMenu";
  import {
    AppearanceMenu,
    AppearancePanel,
  } from "@/components/theme/AppearanceMenu";

  /* -------------------------------------------------------------------------- */
  /*  Constants & helpers                                                       */
  /* -------------------------------------------------------------------------- */

  const SPRING = { type: "spring", stiffness: 380, damping: 32 } as const;
  const SPRING_EASE = "ease-[cubic-bezier(0.34,1.56,0.64,1)]";

  const NAV = [
    { name: "Programs", href: "/programs" },
    { name: "Courses", href: "/courses" },
    { name: "Cohorts", href: "/cohorts" },
    { name: "About", href: "/about" },
    { name: "Contact", href: "/contact" },
    // { name: "Gallery", href: "/gallery" },

  ] as const;

  const FOCUS_RING =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  const noopSubscribe = () => () => {};
  /** true after hydration: guards persisted client-only state (e.g. cart count) */
  function useHydrated() {
    return useSyncExternalStore(noopSubscribe, () => true, () => false);
  }

  /* -------------------------------------------------------------------------- */
  /*  Logo                                                                      */
  /* -------------------------------------------------------------------------- */

  function Logo({ onClick }: { onClick?: () => void }) {
    return (
      <Link
        href="/"
        onClick={onClick}
        aria-label="Accountant Pathfinder, home"
        className={cn("flex shrink-0 items-center gap-2.5 rounded-md", FOCUS_RING)}
      >
        <Image
          src="/AP-Logo-5-1.svg"
          alt=""
          width={32}
          height={32}
          priority
          className="size-8"
        />
        <span className="font-display text-lg font-semibold tracking-tight text-foreground">
          Pathfinder
        </span>
      </Link>
    );
  }

  /* -------------------------------------------------------------------------- */
  /*  Cursor-lit button                                                         */
  /* -------------------------------------------------------------------------- */

  function NavButton({
    href,
    onClick,
    children,
    variant = "primary",
    size = "sm",
    className,
  }: {
    href?: string;
    onClick?: () => void;
    children: ReactNode;
    variant?: "primary" | "outline";
    size?: "sm" | "md";
    className?: string;
  }) {
    const spot = (e: ReactPointerEvent<HTMLElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
      e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
    };

    const cls = cn(
      "relative isolate inline-flex items-center justify-center gap-1.5 overflow-hidden rounded-xl",
      "font-semibold tracking-tight whitespace-nowrap select-none",
      "transition-[transform,box-shadow,background-color,border-color,color] duration-300",
      SPRING_EASE,
      "hover:-translate-y-px active:translate-y-0 active:scale-[0.97]",
      "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:opacity-0",
      "before:transition-opacity before:duration-300 hover:before:opacity-100",
      FOCUS_RING,
      size === "sm" ? "h-9 px-4 text-[13px]" : "h-11 px-5 text-sm",
      variant === "primary" &&
        "bg-primary text-primary-foreground shadow-sm shadow-primary/25 hover:shadow-lg hover:shadow-primary/35 brand-glow-blue before:bg-[radial-gradient(110px_circle_at_var(--mx,50%)_var(--my,50%),color-mix(in_oklch,white_38%,transparent),transparent_70%)]",
      variant === "outline" &&
        "border border-border bg-card text-foreground hover:border-brand-300 hover:text-accent-foreground before:bg-[radial-gradient(110px_circle_at_var(--mx,50%)_var(--my,50%),color-mix(in_oklch,var(--brand-500)_14%,transparent),transparent_70%)]",
      className,
    );

    return href ? (
      <Link href={href} onClick={onClick} onPointerMove={spot} className={cls}>
        {children}
      </Link>
    ) : (
      <button type="button" onClick={onClick} onPointerMove={spot} className={cls}>
        {children}
      </button>
    );
  }

  /* -------------------------------------------------------------------------- */
  /*  Icon button (+ optional count badge)                                      */
  /* -------------------------------------------------------------------------- */

  function IconButton({
    label,
    href,
    onClick,
    badge,
    expanded,
    children,
  }: {
    label: string;
    href?: string;
    onClick?: () => void;
    badge?: number;
    expanded?: boolean;
    children: ReactNode;
  }) {
    const cls = cn(
      "relative grid size-9 place-items-center rounded-xl text-muted-foreground",
      "transition-[transform,background-color,color] duration-300",
      SPRING_EASE,
      "hover:scale-105 hover:bg-accent hover:text-accent-foreground active:scale-95",
      FOCUS_RING,
    );
    const inner = (
      <>
        {children}
        {badge ? (
          <span
            aria-hidden
            className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold tabular-nums text-primary-foreground"
          >
            {badge > 9 ? "9+" : badge}
          </span>
        ) : null}
      </>
    );
    return href ? (
      <Link href={href} aria-label={label} className={cls}>
        {inner}
      </Link>
    ) : (
      <button
        type="button"
        aria-label={label}
        aria-expanded={expanded}
        onClick={onClick}
        className={cls}
      >
        {inner}
      </button>
    );
  }

  /* -------------------------------------------------------------------------- */
  /*  Search trigger                                                            */
  /* -------------------------------------------------------------------------- */

  function SearchTrigger({ onOpen }: { onOpen: () => void }) {
    const isMac = useIsMac();
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label="Search"
        aria-keyshortcuts="Control+K Meta+K"
        className={cn(
          "group flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3",
          "text-[13px] text-muted-foreground transition-colors duration-300",
          "hover:border-brand-300 hover:bg-accent hover:text-accent-foreground",
          FOCUS_RING,
        )}
      >
        <Search
          className="size-4 opacity-70 transition-transform duration-300 group-hover:scale-110"
          aria-hidden
        />
        <span className="hidden xl:inline">Search…</span>
        <kbd className="hidden items-center rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:inline-flex">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>
    );
  }

  /* -------------------------------------------------------------------------- */
  /*  Seasonal island accent                                                    */
  /* -------------------------------------------------------------------------- */

  type SeasonalEvent = {
    name: string;
    decoration: "christmas" | "flag" | "sparkles";
  };

  const SEASONAL_EVENTS = {
    christmas: { name: "Christmas", decoration: "christmas" },
    newYear: { name: "New Year", decoration: "sparkles" },
    independence: { name: "Nigeria Independence Day", decoration: "flag" },
    workersDay: { name: "Workers’ Day", decoration: "flag" },
    womensDay: { name: "International Women’s Day", decoration: "sparkles" },
  } satisfies Record<string, SeasonalEvent>;

  /**
   * Keep seasonal decoration data-driven and intentionally small.
   * Add fixed-date events here; movable dates should be configured explicitly
   * once the organisation's preferred calendar is known.
   */
  function getSeasonalEventKey(date: Date): keyof typeof SEASONAL_EVENTS | null {
    const month = date.getMonth() + 1;
    const day = date.getDate();

    if (month === 12 && day <= 26) return "christmas";
    if ((month === 12 && day >= 27) || (month === 1 && day <= 3)) return "newYear";
    if (month === 10 && day === 1) return "independence";
    if (month === 5 && day === 1) return "workersDay";
    if (month === 3 && day === 8) return "womensDay";

    return null;
  }

  function SeasonalIslandAccent({ visible }: { visible: boolean }) {
    // The server snapshot is null, preventing date-dependent hydration mismatch.
    const eventKey = useSyncExternalStore(
      noopSubscribe,
      () => getSeasonalEventKey(new Date()),
      () => null,
    );
    const event = eventKey ? SEASONAL_EVENTS[eventKey] : null;

    if (!visible || !event) return null;

    return (
      <span
        aria-hidden="true"
        title={event.name}
        className="pointer-events-none absolute -top-3 left-7 z-30"
      >
        {event.decoration === "christmas" ? (
          <svg viewBox="0 0 34 28" className="h-7 w-8 drop-shadow-sm">
            <path d="M5 20 18 3c1-1 3 0 3 2l7 15H5Z" fill="#C83B3B" />
            <path d="M5 19c5-2 18-2 24 0l2 5c-8-2-20-2-28 0l2-5Z" fill="#F8F7F2" />
            <circle cx="21" cy="4" r="3.5" fill="#F8F7F2" />
          </svg>
        ) : event.decoration === "flag" ? (
          <Flag className="size-5 text-primary drop-shadow-sm" />
        ) : (
          <Sparkles className="size-5 text-primary drop-shadow-sm" />
        )}
      </span>
    );
  }

  /* -------------------------------------------------------------------------- */
  /*  Public navbar                                                             */
  /* -------------------------------------------------------------------------- */

  export default function PublicNavbar() {
    const pathname = usePathname();
    const osReduce = useReducedMotion();
    const { reduceMotion } = useAppearance();
    const reduce = !!osReduce || reduceMotion;

    // Optional: the public shell must render even when no provider is mounted
    const auth = useOptionalAuth();
    const user = auth?.user ?? null;
    // False until the first /auth/me check settles (no provider = nothing to wait for)
    const authReady = auth ? auth.hydrated : true;
    const cartCount = useCart((s) => s.getItemCount()); // adjust to your store shape
    const cartHydrated = useCartHasHydrated();
    const hydrated = useHydrated();

    const isStaff = user?.role === "admin" || user?.role === "superadmin";
    const dashboardHref = isStaff ? "/admin" : "/dashboard";

    const [scrolled, setScrolled] = useState(false);
    const [hoverKey, setHoverKey] = useState<string | null>(null);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);

    const closeDrawer = useCallback(() => setMobileOpen(false), []);
    const drawer = useModalDialog(mobileOpen, closeDrawer);

    /* Scroll state with hysteresis (no flicker around the threshold) */
    const { scrollY, scrollYProgress } = useScroll();
    useMotionValueEvent(scrollY, "change", (y) =>
      setScrolled((s) => (s ? y > 4 : y > 16)),
    );
    useEffect(() => {
      if (window.scrollY > 16) {
        // Restore the compact header when a page is loaded at a scrolled position.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setScrolled(true);
      }
    }, []);

    const smooth = useSpring(scrollYProgress, {
      stiffness: 140,
      damping: 30,
      restDelta: 0.001,
    });
    const progress = reduce ? scrollYProgress : smooth;

    /* Browser back/forward can change routes without clicking a navbar link. */
    useEffect(() => {
      const onPopState = () => {
        setMobileOpen(false);
        setHoverKey(null);
      };
      window.addEventListener("popstate", onPopState);
      return () => window.removeEventListener("popstate", onPopState);
    }, []);

    /* Growing past the mobile breakpoint closes the drawer */
    useEffect(() => {
      const mq = window.matchMedia("(min-width: 1024px)");
      const onChange = () => mq.matches && setMobileOpen(false);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }, []);

    const isActive = useCallback(
      (href: string) => pathname === href || pathname.startsWith(`${href}/`),
      [pathname],
    );

    const activeKey = NAV.find((l) => isActive(l.href))?.name ?? null;
    const pillOn = (key: string) =>
      hoverKey === key || (hoverKey === null && activeKey === key);
    const pillSpring = reduce ? { duration: 0 } : SPRING;

    const openSearch = () => {
      setMobileOpen(false);
      setSearchOpen(true);
    };

    const cartLabel =
      hydrated && cartCount > 0
        ? `Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`
        : "Cart";

    return (
      <>
        <a
          href="#main"
          className={cn(
            "sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-[100]",
            "focus-visible:rounded-xl focus-visible:bg-primary focus-visible:px-4 focus-visible:py-2.5",
            "focus-visible:text-sm focus-visible:font-semibold focus-visible:text-primary-foreground",
            FOCUS_RING,
          )}
        >
          Skip to content
        </a>

        <header className="sticky top-0 z-40 h-(--nav-h) w-full">
          {/* Full-bleed bar: a SIBLING of the island, so the two backdrop blurs
              never nest (nested backdrop-filters silently disable each other). */}
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-0 border-b border-border bg-background/85 backdrop-blur-md",
              "transition-opacity duration-500",
              scrolled ? "opacity-0" : "opacity-100",
            )}
          />

          {/* Floating island */}
          <div
            style={{ contain: "layout style" }}
            className={cn(
              "relative isolate mx-auto flex h-(--nav-h) items-center border",
              "transition-[max-width,padding,border-radius,background-color,border-color,box-shadow,translate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
              scrolled
                ? "max-w-[min(72rem,calc(100%_-_1rem))] translate-y-2 rounded-2xl border-border bg-background/75 px-4 shadow-lg shadow-brand-navy/10 backdrop-blur-xl"
                : "max-w-[88rem] border-transparent px-[clamp(1rem,4vw,3rem)]",
            )}
          >
            <Logo />
            <SeasonalIslandAccent visible={scrolled} />

            {/* Desktop nav */}
            <LayoutGroup id="public-nav">
              <nav
                aria-label="Main"
                onMouseLeave={() => setHoverKey(null)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) setHoverKey(null);
                }}
                className="ml-6 hidden flex-1 items-center gap-0.5 lg:flex xl:ml-8"
              >
                {NAV.map((link) => {
                  const active = isActive(link.href);
                  return (
                    <Link
                      key={link.name}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setHoverKey(null)}
                      onMouseEnter={() => setHoverKey(link.name)}
                      onFocus={() => setHoverKey(link.name)}
                      className={cn(
                        "relative flex items-center rounded-xl px-3.5 py-2 text-[13.5px] font-bold tracking-tight transition-colors duration-200",
                        pillOn(link.name) || active
                          ? "text-foreground"
                          : "text-muted-foreground",
                        FOCUS_RING,
                      )}
                    >
                      {pillOn(link.name) && (
                        <motion.span
                          layoutId="public-nav-pill"
                          transition={pillSpring}
                          className="absolute inset-0 rounded-xl bg-accent"
                        />
                      )}
                      {active && (
                        <span className="pointer-events-none absolute inset-x-0 -bottom-1 flex justify-center">
                          <motion.span
                            layoutId="public-nav-dot"
                            transition={pillSpring}
                            className="size-1 rounded-full bg-primary"
                          />
                        </span>
                      )}
                      <span className="relative z-10">{link.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </LayoutGroup>

            {/* Desktop actions */}
            <div className="ml-auto hidden items-center gap-1.5 lg:flex">
              <SearchTrigger onOpen={() => setSearchOpen(true)} />
              <IconButton
                href="/cart"
                label={cartLabel}
                badge={cartHydrated ? cartCount : 0}
              >
                <ShoppingCart className="size-[18px]" aria-hidden />
              </IconButton>
              <AppearanceMenu />

              <span className="mx-1 h-5 w-px bg-border" aria-hidden />

              {!authReady ? (
                <span
                  aria-hidden
                  className="h-9 w-44 animate-pulse rounded-xl bg-secondary"
                />
              ) : user ? (
                <NavButton href={dashboardHref}>
                  {isStaff ? "Admin" : "Dashboard"}
                  <ArrowRight className="size-3.5" aria-hidden />
                </NavButton>
              ) : (
                <>
                  <NavButton href="/login" variant="outline">
                    Sign in
                  </NavButton>
                  <NavButton href="/apply">
                    Apply now
                    <ArrowRight className="size-3.5" aria-hidden />
                  </NavButton>
                </>
              )}
            </div>

            {/* Mobile actions */}
            <div className="ml-auto flex items-center gap-1 lg:hidden">
              <IconButton label="Search" onClick={() => setSearchOpen(true)}>
                <Search className="size-[18px]" aria-hidden />
              </IconButton>
              <IconButton
                href="/cart"
                label={cartLabel}
                badge={hydrated ? cartCount : 0}
              >
                <ShoppingCart className="size-[18px]" aria-hidden />
              </IconButton>
              <IconButton
                label="Open navigation menu"
                expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
              >
                <Menu className="size-5 text-foreground" aria-hidden />
              </IconButton>
            </div>

            {/* Scroll progress hairline */}
            <motion.span
              aria-hidden
              style={{ scaleX: progress, transformOrigin: "0% 50%" }}
              className="pointer-events-none absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-gradient-to-r from-brand-amber via-primary to-brand-indigo"
            />
          </div>
        </header>

        {/* One palette, shared by trigger, mobile button and ⌘K / "/" */}
        <CommandMenu open={searchOpen} onOpenChange={setSearchOpen} />

        {/* Mobile drawer: native modal dialog (focus trap, Esc, inert page) */}
        <dialog
          // eslint-disable-next-line react-hooks/refs -- native dialog ref is required by the modal hook.
          ref={drawer.ref}
          // eslint-disable-next-line react-hooks/refs -- modal hook supplies native dialog event props.
          {...drawer.dialogProps}
          aria-label="Navigation menu"
          className="pf-dialog pf-dialog--sheet"
        >
          <div className="flex h-full flex-col border-l border-border bg-background shadow-2xl">
            <div className="flex h-(--nav-h) shrink-0 items-center justify-between border-b border-border px-5">
              <Logo onClick={closeDrawer} />
              <IconButton label="Close menu" onClick={closeDrawer}>
                <X className="size-[18px]" aria-hidden />
              </IconButton>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain">
              <nav aria-label="Main" className="py-2">
                {NAV.map((link, idx) => {
                  const active = isActive(link.href);
                  return (
                    <Link
                      key={link.name}
                      href={link.href}
                      onClick={closeDrawer}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-4 px-5 py-3.5 font-display text-[1.3rem] font-bold tracking-tight transition-colors",
                        active ? "text-primary" : "text-foreground hover:text-primary",
                        FOCUS_RING,
                      )}
                    >
                      <span className="font-mono text-[11px] font-medium tabular-nums text-brand-indigo">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="flex-1">{link.name}</span>
                      {active && <span className="size-1.5 rounded-full bg-primary" />}
                    </Link>
                  );
                })}

                <button
                  type="button"
                  onClick={openSearch}
                  className={cn(
                    "mt-1 flex w-full items-center gap-4 px-5 py-3.5 text-left text-muted-foreground transition-colors hover:text-foreground",
                    FOCUS_RING,
                  )}
                >
                  <Search className="size-[18px]" aria-hidden />
                  <span className="text-sm font-semibold tracking-tight">Search</span>
                </button>
              </nav>

              <div className="mx-5 border-t border-border pt-5 pb-6">
                <p className="mb-4 font-display text-sm font-semibold tracking-tight text-foreground">
                  Appearance
                </p>
                <AppearancePanel />
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {!authReady ? (
                <span
                  aria-hidden
                  className="h-11 w-full animate-pulse rounded-xl bg-secondary"
                />
              ) : user ? (
                <NavButton href={dashboardHref} onClick={closeDrawer} size="md">
                  {isStaff ? "Go to admin" : "Go to dashboard"}
                  <ArrowRight className="size-4" aria-hidden />
                </NavButton>
              ) : (
                <>
                  <NavButton href="/apply" onClick={closeDrawer} size="md">
                    Apply now
                    <ArrowRight className="size-4" aria-hidden />
                  </NavButton>
                  <NavButton
                    href="/login"
                    onClick={closeDrawer}
                    variant="outline"
                    size="md"
                  >
                    Sign in
                  </NavButton>
                </>
              )}
            </div>
          </div>
        </dialog>
      </>
    );
  }