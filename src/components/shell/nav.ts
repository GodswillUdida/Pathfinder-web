// src/components/shell/nav.ts
import {
  Award, Bell, BookOpen, CalendarClock, Compass, CreditCard, FolderKanban,
  GraduationCap, Layers, LayoutDashboard, Library, LifeBuoy, Megaphone, MessagesSquare,
  Receipt, Settings, ShieldCheck, Star, Ticket, Users, UsersRound, Video,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types/domain";
import type { Workspace } from "@/lib/roles";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Destinations without ready=true are intentionally shown as unavailable. */
  ready?: boolean;
  exact?: boolean;
  /** Restrict to these roles (default: everyone who can see the workspace). */
  roles?: readonly Role[];
}
export interface NavGroup {
  label?: string;
  items: readonly NavItem[];
}

export const NAV: Record<Workspace, readonly NavGroup[]> = {
  student: [
    {
      items: [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, ready: true, exact: true },
        { label: "My learning", href: "/my-learning", icon: BookOpen, ready: true },
        { label: "Explore courses", href: "/dashboard/explore", icon: Compass, ready: true },
      ],
    },
    {
      label: "Community",
      items: [
        { label: "Cohorts & chat", href: "/community", icon: MessagesSquare, ready: true },
        { label: "Certificates", href: "/certificates", icon: Award, ready: true },
      ],
    },
    {
      label: "Account",
      items: [
        { label: "Orders", href: "/orders", icon: Receipt, ready: true },
        { label: "Notifications", href: "/notifications", icon: Bell, ready: true },
        { label: "Settings", href: "/settings", icon: Settings, ready: true },
      ],
    },
  ],
  instructor: [
    {
      items: [
        { label: "Overview", href: "/instructor", icon: LayoutDashboard, ready: true, exact: true },
        { label: "My courses", href: "/instructor/courses", icon: Library, ready: true },
        { label: "My cohorts", href: "/instructor/cohorts", icon: CalendarClock, ready: true },
        { label: "Learners", href: "/instructor/learners", icon: GraduationCap, ready: true },
      ],
    },
    {
      label: "Teaching",
      items: [
        { label: "Live sessions", href: "/instructor/sessions", icon: Video, ready: true },
        { label: "Announcements", href: "/instructor/announcements", icon: Megaphone, ready: true },
        { label: "Cohort chat", href: "/instructor/community", icon: MessagesSquare, ready: true },
      ],
    },
    {
      label: "Account",
      items: [{ label: "Profile settings", href: "/instructor/settings", icon: Settings, ready: true }],
    },
  ],
  admin: [
    {
      items: [{ label: "Overview", href: "/admin", icon: LayoutDashboard, ready: true, exact: true }],
    },
    {
      label: "Catalog",
      items: [
        { label: "Programs", href: "/admin/programs", icon: FolderKanban },
        { label: "Courses", href: "/admin/courses", icon: Layers },
        { label: "Cohorts", href: "/admin/cohorts", icon: CalendarClock },
      ],
    },
    {
      label: "People",
      items: [
        { label: "Students", href: "/admin/students", icon: GraduationCap },
        { label: "Enrollments", href: "/admin/enrollments", icon: Users },
        { label: "Team", href: "/admin/team", icon: UsersRound, roles: ["superadmin"] },
      ],
    },
    {
      label: "Revenue",
      items: [
        { label: "Payments", href: "/admin/payments", icon: CreditCard },
        { label: "Promotions", href: "/admin/promotions", icon: Megaphone },
      ],
    },
    {
      label: "System",
      items: [
        { label: "Meeting accounts", href: "/admin/meeting-accounts", icon: Video },
        { label: "Settings", href: "/admin/settings", icon: ShieldCheck },
      ],
    },
  ],
  support: [
  {
    items: [
      {
        label: "Overview",
        href: "/support",
        icon: LayoutDashboard,
        ready: true,
        exact: true,
      },
    ],
  },
  {
    label: "Support",
    items: [
      { label: "Tickets", href: "/support/tickets", icon: Ticket },
      { label: "Learning issues", href: "/support/learning-issues", icon: BookOpen },
      { label: "Escalations", href: "/support/escalations", icon: LifeBuoy  },
    ],
  },
  {
    label: "People & transactions",
    items: [
      { label: "Applicants & students", href: "/support/people", icon: Users },
      { label: "Orders & payments", href: "/support/orders", icon: CreditCard },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "Notifications", href: "/support/notifications", icon: Bell },
      { label: "Settings", href: "/support/settings", icon: Settings },
    ],
  },
],
};

export function navFor(ws: Workspace, role: Role): NavGroup[] {
  return NAV[ws]
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || i.roles.includes(role)) }))
    .filter((g) => g.items.length > 0);
}

export function isActive(item: NavItem, pathname: string): boolean {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(item.href + "/");
}
