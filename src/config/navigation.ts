import {
  LayoutDashboard,
  Inbox,
  CalendarDays,
  Target,
  Contact,
  Building2,
  TrendingUp,
  ListChecks,
  Activity,
  Goal as GoalIcon,
  Stamp,
  Bell,
  BarChart3,
  Upload,
  Download,
  ScrollText,
  Settings2,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  labelKey: string;
  icon: LucideIcon;
  /** "module.action" required to see this item; omit for all authenticated users. */
  permission?: string;
};

export type NavSection = {
  labelKey: string;
  items: NavItem[];
};

export const NAVIGATION: NavSection[] = [
  {
    labelKey: "nav.workspace",
    items: [
      { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
      { href: "/my-work", labelKey: "nav.myWork", icon: Inbox },
      { href: "/calendar", labelKey: "nav.calendar", icon: CalendarDays },
      { href: "/leads", labelKey: "nav.leads", icon: Target },
      { href: "/contacts", labelKey: "nav.contacts", icon: Contact },
      { href: "/accounts", labelKey: "nav.accounts", icon: Building2 },
      { href: "/opportunities", labelKey: "nav.opportunities", icon: TrendingUp },
      { href: "/tasks", labelKey: "nav.tasks", icon: ListChecks },
      { href: "/activities", labelKey: "nav.activities", icon: Activity },
    ],
  },
  {
    labelKey: "nav.enterprise",
    items: [
      { href: "/goals", labelKey: "nav.goals", icon: GoalIcon, permission: "goal.view" },
      { href: "/approvals", labelKey: "nav.approvals", icon: Stamp },
      { href: "/notifications", labelKey: "nav.notifications", icon: Bell },
      { href: "/reports", labelKey: "nav.reports", icon: BarChart3, permission: "report.view" },
    ],
  },
  {
    labelKey: "nav.administration",
    items: [
      { href: "/import", labelKey: "nav.import", icon: Upload, permission: "lead.import" },
      { href: "/export", labelKey: "nav.export", icon: Download, permission: "lead.export" },
      { href: "/audit", labelKey: "nav.audit", icon: ScrollText, permission: "audit.viewAudit" },
      { href: "/admin", labelKey: "nav.admin", icon: Settings2, permission: "admin.manageSettings" },
    ],
  },
];
