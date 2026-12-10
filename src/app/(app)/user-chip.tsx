import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/user";

export async function UserChip() {
  const user = await getCurrentUser();
  const initial = user?.email?.charAt(0).toUpperCase() ?? "?";
  return (
    <Link
      href="/reglages"
      aria-label={user?.email ? `Réglages du compte ${user.email}` : "Réglages"}
      className="grid size-11 place-items-center rounded-full border border-border-strong bg-elevated font-display font-semibold"
    >
      {initial}
    </Link>
  );
}
