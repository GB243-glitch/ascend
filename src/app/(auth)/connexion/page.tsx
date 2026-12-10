import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/layout/logo";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

export default function ConnexionPage() {
  const configured = getSupabaseEnv() !== null;
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <div className="flex flex-col gap-3">
          <Logo />
          <h1 className="font-display text-3xl font-semibold">Elevate your life.</h1>
          <p className="text-text-muted">Connectez-vous pour retrouver votre progression.</p>
        </div>
        {!configured && (
          <p role="status" className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm text-warning">
            Supabase n&apos;est pas configuré : renseignez les variables de .env.example.
          </p>
        )}
        <Suspense fallback={<div className="h-72" aria-busy="true" />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
