import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/layout/logo";
import { ActionForm } from "@/components/ui/action-form";
import { Field, inputClass } from "@/components/ui/field";
import { TimezoneSelect } from "@/components/forms/timezone-select";
import { completeOnboarding } from "@/lib/actions/profile";
import { requireContext } from "@/lib/data/context";

export const metadata: Metadata = { title: "Bienvenue" };

async function OnboardingForm() {
  const { profile } = await requireContext();
  if (profile?.onboarded_at) redirect("/dashboard");
  return (
    <ActionForm action={completeOnboarding} submitLabel="C'est parti">
      <Field label="Votre prénom">
        <input name="display_name" required maxLength={80} autoComplete="given-name" defaultValue={profile?.display_name ?? ""} className={inputClass} />
      </Field>
      <Field label="Votre fuseau horaire" hint="Il sert à savoir quand commence et finit votre journée.">
        <TimezoneSelect current={profile?.timezone ?? "Africa/Lagos"} preferBrowser />
      </Field>
    </ActionForm>
  );
}

export default function WelcomePage() {
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <div className="flex w-full max-w-md flex-col gap-8">
        <div className="flex flex-col gap-3">
          <Logo />
          <h1 className="font-display text-3xl font-semibold">Bienvenue dans ASCEND</h1>
          <p className="text-text-muted">
            Deux questions pour commencer. Ensuite, vous créerez votre premier objectif et vos premières habitudes.
          </p>
        </div>
        <Suspense fallback={<div className="h-64" aria-busy="true" />}>
          <OnboardingForm />
        </Suspense>
      </div>
    </main>
  );
}
