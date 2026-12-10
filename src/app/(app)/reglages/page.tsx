import type { Metadata } from "next";
import { Card, CardTitle } from "@/components/ui/card";
import { Button, buttonClasses } from "@/components/ui/button";
import { ThemeSelector } from "@/components/layout/theme-selector";
import { signOut } from "@/lib/auth/actions";
import { Suspense } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { Field, inputClass } from "@/components/ui/field";
import { TimezoneSelect } from "@/components/forms/timezone-select";
import { deleteAccount, updateProfile, updateReminders } from "@/lib/actions/profile";
import { requireContext } from "@/lib/data/context";
import { getSettings } from "@/lib/data/queries";
import { WEEKDAY_NAMES } from "@/lib/dates";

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

async function RemindersForm() {
  const context = await requireContext();
  const settings = await getSettings(context);
  const time = (settings?.evening_review_at ?? "21:00").slice(0, 5);
  const day = settings?.weekly_review_day ?? 0;
  return (
    <ActionForm action={updateReminders} submitLabel="Enregistrer les rappels">
      <Field label="Heure de la revue du soir" hint="Après cette heure, le tableau de bord vous rappelle de faire votre revue du jour.">
        <input type="time" name="evening_review_at" required defaultValue={time} className={inputClass} />
      </Field>
      <Field label="Jour de la revue de la semaine" hint="Ce jour-là, le tableau de bord vous propose la revue de la semaine.">
        <select name="weekly_review_day" defaultValue={String(day)} className={inputClass}>
          {WEEKDAY_NAMES.map((name, index) => (
            <option key={name} value={index}>
              {name.charAt(0).toUpperCase() + name.slice(1)}
            </option>
          ))}
        </select>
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
        <CardTitle>Rappels</CardTitle>
        <p className="text-sm text-text-muted">Les rappels s&apos;affichent dans l&apos;application, sur votre tableau de bord.</p>
        <Suspense fallback={<div className="h-40" aria-busy="true" />}>
          <RemindersForm />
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
      <Card className="flex flex-col gap-4">
        <CardTitle>Mes données</CardTitle>
        <p className="text-sm text-text-muted">
          Vos données vous appartiennent. Téléchargez-les à tout moment dans un fichier lisible (JSON).
        </p>
        <div>
          <a href="/export" download className={buttonClasses("secondary")}>
            Télécharger mes données
          </a>
        </div>
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <h3 className="font-semibold text-error">Supprimer mon compte</h3>
          <p className="text-sm text-text-muted">
            Tout sera effacé : objectifs, journal, revues, mesures, parcours. Cette action est définitive. Pensez à télécharger vos données avant.
          </p>
          <ActionForm action={deleteAccount} submitLabel="Supprimer définitivement" submitVariant="danger">
            <Field label="Pour confirmer, tapez SUPPRIMER">
              <input name="confirmation" required autoComplete="off" className={inputClass} />
            </Field>
          </ActionForm>
        </div>
      </Card>
    </div>
  );
}
