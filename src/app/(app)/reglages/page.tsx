import type { Metadata } from "next";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ThemeSelector } from "@/components/layout/theme-selector";
import { signOut } from "@/lib/auth/actions";

export const metadata: Metadata = { title: "Réglages" };

export default function SettingsPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="font-display text-3xl font-semibold">Réglages</h1>
      <Card className="flex flex-col gap-4">
        <CardTitle>Apparence</CardTitle>
        <p className="text-sm text-text-muted">Le thème suit votre système, sauf si vous en choisissez un. Le choix est gardé sur cet appareil.</p>
        <ThemeSelector />
      </Card>
      <Card className="flex flex-col gap-4">
        <CardTitle>Compte</CardTitle>
        <form action={signOut}>
          <Button type="submit" variant="secondary">Se déconnecter</Button>
        </form>
      </Card>
    </div>
  );
}
