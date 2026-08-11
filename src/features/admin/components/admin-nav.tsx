"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";

const ITEMS = [
  { href: "/admin/users", labelKey: "nav.users" },
  { href: "/admin/roles", labelKey: "nav.roles" },
  { href: "/admin/settings", labelKey: "nav.settings" },
  { href: "/admin/automations", labelKey: "nav.automations" },
  { href: "/admin/forms", labelKey: "nav.forms" },
];

export function AdminNav() {
  const pathname = usePathname();
  const t = useT();
  return (
    <nav className="border-border flex gap-1 border-b px-6">
      {ITEMS.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "ease-[--ease-spring] relative rounded-t-md px-3 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              active ? "text-foreground font-medium" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(item.labelKey)}
            {active && <span className="bg-accent absolute inset-x-3 bottom-0 h-0.5 rounded-full" />}
          </Link>
        );
      })}
    </nav>
  );
}
