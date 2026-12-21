// src/components/shell/nav.ts
import {
  Award, Bell, BookOpen, CalendarClock, Compass, FolderKanban,
  GraduationCap, LayoutDashboard, Library, LifeBuoy, Megaphone, MessagesSquare,
  Receipt, Settings, Ticket, Users, UsersRound, Video,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types/domain";
import type { Workspace } from "@/lib/roles";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  ready?: boolean;
  exact?: boolean;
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
      items: [
        { label: "Overview", href: "/admin", icon: LayoutDashboard, ready: true, exact: true },
      ],
    },
    {
      label: "Learning operations",
      items: [
        { label: "Programmes", href: "/admin/programs", icon: FolderKanban, ready: true },
        { label: "Courses", href: "/admin/courses", icon: BookOpen, ready: true },
        { label: "Cohorts", href: "/admin/cohorts", icon: CalendarClock, ready: true },
        { label: "Learners", href: "/admin/students", icon: GraduationCap, ready: true },
      ],
    },
    {
      label: "Teaching operations",
      items: [
        { label: "Live sessions & attendance", href: "/admin/sessions", icon: Video, ready: true },
        { label: "Announcements", href: "/admin/announcements", icon: Megaphone, ready: true },
        { label: "Cohort chat", href: "/admin/community", icon: MessagesSquare, ready: true },
      ],
    },
    {
      label: "Admissions & access",
      items: [
        { label: "Applications", href: "/admin/applications", icon: Users, ready: true },
        { label: "Enrollments", href: "/admin/enrollments", icon: UsersRound, ready: true },
        { label: "User directory", href: "/admin/team", icon: UsersRound, ready: true },
        { label: "Certificates", href: "/admin/certificates", icon: Award, ready: true },
      ],
    },
  ],
  support: [
    {
      items: [
        { label: "Overview", href: "/support", icon: LayoutDashboard, ready: false, exact: true },
      ],
    },
    {
      label: "Support",
      items: [
        { label: "Tickets", href: "/support/tickets", icon: Ticket, ready: false },
        { label: "Learning issues", href: "/support/learning-issues", icon: BookOpen, ready: false },
        { label: "Escalations", href: "/support/escalations", icon: LifeBuoy, ready: false },
      ],
    },
    {
      label: "People & transactions",
      items: [
        { label: "Applicants & students", href: "/support/people", icon: Users, ready: false },
        { label: "Orders & payments", href: "/support/orders", icon: Receipt, ready: false },
      ],
    },
    {
      label: "Account",
      items: [
        { label: "Notifications", href: "/support/notifications", icon: Bell, ready: false },
        { label: "Settings", href: "/support/settings", icon: Settings, ready: false },
      ],
    },
  ],
};

export function navFor(ws: Workspace, role: Role): NavGroup[] {
  return NAV[ws]
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.roles || item.roles.includes(role)),
    }))
    .filter((group) => group.items.length > 0);
}

export function isActive(item: NavItem, pathname: string): boolean {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(item.href + "/");
}
