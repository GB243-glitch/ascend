"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DOMAINS, PRIMARY_NAV, REVIEWS, SECONDARY_NAV, isActivePath } from "@/lib/navigation";
import { cn } from "@/lib/cn";
import { Logo } from "./logo";

function NavLink({ href, children, active, indent = true }: { href: string; children: React.ReactNode; active: boolean; indent?: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors duration-100",
        active ? "bg-nav-active font-semibold text-text" : "text-text-muted hover:bg-elevated hover:text-text",
        !active && indent && "pl-6",
      )}
    >
      {active && <span aria-hidden="true" className="h-4 w-1 rounded-sm bg-primary" />}
      {children}
    </Link>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return <p className="px-2.5 pb-1.5 pt-4 text-[11px] font-semibold tracking-[0.14em] text-text-subtle">{children}</p>;
}

export function Sidebar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigation principale" className="hidden w-60 shrink-0 print:hidden flex-col gap-0.5 border-r border-border bg-surface px-4 py-6 lg:flex">
      <Link href="/dashboard" className="px-2 pb-5" aria-label="ASCEND, retour au dashboard">
        <Logo />
      </Link>
      {PRIMARY_NAV.map((item) => (
        <NavLink key={item.href} href={item.href} active={isActivePath(pathname, item.href)}>
          {item.label}
        </NavLink>
      ))}
      <GroupLabel>DOMAINES</GroupLabel>
      {DOMAINS.map((d) => (
        <NavLink key={d.code} href={d.href} active={isActivePath(pathname, d.href)}>
          <span aria-hidden="true" className={cn("size-2 rounded-full", d.dotClass)} />
          {d.navLabel}
        </NavLink>
      ))}
      <GroupLabel>REVUES</GroupLabel>
      {REVIEWS.map((r) => (
        <NavLink key={r.period} href={r.href} active={isActivePath(pathname, r.href)}>
          {r.navLabel}
        </NavLink>
      ))}
      <div className="flex-1" />
      {SECONDARY_NAV.map((item) => (
        <NavLink key={item.href} href={item.href} active={isActivePath(pathname, item.href)}>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
