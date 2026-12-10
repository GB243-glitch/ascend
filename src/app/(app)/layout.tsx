import { Suspense } from "react";
import Link from "next/link";
import { Sidebar } from "@/components/layout/sidebar";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Logo } from "@/components/layout/logo";
import { UserChip } from "./user-chip";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen">
      <Suspense fallback={<div className="hidden w-60 shrink-0 border-r border-border bg-surface lg:block" />}>
        <Sidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center print:hidden justify-between px-5 pt-6 lg:px-10">
          <Link href="/dashboard" className="lg:hidden" aria-label="ASCEND, retour au dashboard">
            <Logo />
          </Link>
          <div className="hidden lg:block" />
          <Suspense fallback={<span className="size-11 rounded-full bg-elevated" aria-hidden="true" />}>
            <UserChip />
          </Suspense>
        </header>
        <main className="flex-1 px-5 pb-32 pt-4 lg:px-10 lg:pb-10 print:p-0">{children}</main>
      </div>
      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </div>
  );
}
