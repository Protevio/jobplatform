import {
  LayoutDashboard,
  FileText,
  Search,
  Send,
  CreditCard,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  section?: string;
}

export const dashboardNav: NavItem[] = [
  {
    title: "Overview",
    href: "/overview",
    icon: LayoutDashboard,
    section: "MAIN",
  },
  {
    title: "Jobs",
    href: "/jobs",
    icon: Search,
    section: "MAIN",
  },
  {
    title: "Applications",
    href: "/applications",
    icon: Send,
    section: "MAIN",
  },
  {
    title: "Resume",
    href: "/resume",
    icon: FileText,
    section: "TOOLS",
  },
  {
    title: "Subscription",
    href: "/subscription",
    icon: CreditCard,
    section: "ACCOUNT",
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
    section: "ACCOUNT",
  },
];
