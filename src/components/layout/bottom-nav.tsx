"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MOBILE_NAV, isActivePath } from "@/lib/navigation";
import { cn } from "@/lib/cn";

const ICONS = {
  home: <path d="M3 11 12 4l9 7v9H3z" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  chart: <path d="M4 19V9M10 19V5M16 19v-7" />,
  book: <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11" />,
};

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigation"
      className="print:hidden fixed inset-x-3 bottom-4 z-20 grid h-[68px] grid-cols-5 items-center rounded-[22px] border border-border-strong bg-elevated/90 text-center text-[11px] backdrop-blur-md lg:hidden"
    >
      {MOBILE_NAV.map((item) => {
        const active = isActivePath(pathname, item.href);
        if (item.icon === "plus") {
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              className="grid size-[52px] place-items-center justify-self-center rounded-2xl bg-primary-600 text-white"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                {ICONS.plus}
              </svg>
            </Link>
          );
        }
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn("flex min-h-11 flex-col items-center justify-center gap-0.5", active ? "font-semibold text-link" : "text-text-muted")}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              {ICONS[item.icon]}
            </svg>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
