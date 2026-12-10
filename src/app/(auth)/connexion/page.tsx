import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Suspense } from "react";
import { AscendScene } from "@/components/auth/ascend-scene";
import "@/components/auth/auth.css";
import { DOMAINS } from "@/lib/navigation";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

function AnimatedLogo() {
  return (
    <span className="flex items-center gap-3">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#c9bfff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="auth-logo" aria-hidden="true">
        <path d="M4 20 12 4l8 16" />
        <path d="M8 13h8" />
      </svg>
      <span className="font-display text-xl font-bold tracking-[0.14em] text-white">ASCEND</span>
    </span>
  );
}

export default function ConnexionPage() {
  const configured = getSupabaseEnv() !== null;
  return (
    <main className="auth-page">
      <AscendScene />
      <div className="mx-auto grid min-h-dvh w-full max-w-6xl grid-cols-[minmax(0,1fr)] content-center items-center gap-7 px-5 py-8 sm:gap-10 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16">
        <section className="flex flex-col gap-5 lg:gap-7">
          <div className="auth-enter" style={delay(0)}>
            <AnimatedLogo />
          </div>
          <h1 className="auth-title font-display text-4xl font-semibold leading-[1.05] sm:text-5xl lg:text-7xl" style={delay(150)}>
            Elevate
            <br />
            your life.
          </h1>
          <p className="auth-enter hidden max-w-md text-[15px] text-white/75 sm:block lg:text-lg" style={delay(300)}>
            Un pas chaque jour, dans les cinq domaines de votre vie. Connectez-vous pour reprendre votre ascension.
          </p>
          <ul className="hidden flex-wrap gap-2 sm:flex" aria-label="Les cinq domaines">
            {DOMAINS.map((d, i) => (
              <li key={d.code} className="auth-chip auth-enter" style={delay(450 + i * 90)}>
                <span className={`size-2 rounded-full ${d.dotClass}`} aria-hidden="true" />
                {d.label}
              </li>
            ))}
          </ul>
        </section>

        <div className="auth-card auth-enter w-full max-w-[440px] justify-self-center lg:justify-self-end" style={delay(250)}>
          {!configured && (
            <p role="status" className="mb-4 rounded-xl bg-amber-300/15 p-3 text-sm text-amber-200">
              Supabase n&apos;est pas configuré : renseignez les variables de .env.example.
            </p>
          )}
          <Suspense fallback={<div className="h-80" aria-busy="true" />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
