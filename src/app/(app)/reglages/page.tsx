import type { Metadata } from "next";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ThemeSelector } from "@/components/layout/theme-selector";
import { signOut } from "@/lib/auth/actions";
import { Suspense } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { Field, inputClass } from "@/components/ui/field";
import { TimezoneSelect } from "@/components/forms/timezone-select";
import { updateProfile } from "@/lib/actions/profile";
import { requireContext } from "@/lib/data/context";

async function ProfileForm() {
  const { profile, email } = await requireContext();
  return (
    <ActionForm action={updateProfile} submitLabel="Enregistrer">
      {email && <p className="text-sm text-text-muted">Connecté avec {email}</p>}
      <Field label="Prénom">
        <input name="display_name" required maxLength={80} defaultValue={profile?.display_name ?? ""} className={inputClass} />
      </Field>
      <Field label="Fuseau horaire" hint="Il fixe le début et la fin de votre journée.">
        <TimezoneSelect current={profile?.timezone ?? "Africa/Lagos"} preferBrowser={!profile?.onboarded_at} />
      </Field>
    </ActionForm>
  );
}

export const metadata: Metadata = { title: "Réglages" };

export default function SettingsPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="font-display text-3xl font-semibold">Réglages</h1>
      <Card className="flex flex-col gap-4">
        <CardTitle>Profil</CardTitle>
        <Suspense fallback={<div className="h-48" aria-busy="true" />}>
          <ProfileForm />
        </Suspense>
      </Card>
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
