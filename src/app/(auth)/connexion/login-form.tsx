"use client";

import type { CSSProperties } from "react";
import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, signUp, type AuthFormState } from "@/lib/auth/actions";

type Mode = "signin" | "signup";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

function Icon({ name }: { name: "mail" | "lock" | "eye" | "eye-off" | "arrow" }) {
  const paths = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></>,
    lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
    eye: <><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></>,
    "eye-off": <><path d="M10.6 5.6A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.4M6.6 6.6C4 8.3 2.5 12 2.5 12s3.5 6.5 9.5 6.5a9.5 9.5 0 0 0 5.4-1.6" /><path d="m3 3 18 18M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  } as const;
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={name === "arrow" ? "auth-arrow" : undefined}>
      {paths[name]}
    </svg>
  );
}

export function LoginForm() {
  const [mode, setMode] = useState<Mode>("signin");
  const [showPassword, setShowPassword] = useState(false);
  const searchParams = useSearchParams();
  const suite = searchParams.get("suite") ?? "";
  const accountDeleted = searchParams.get("compte") === "supprime";
  const [signInState, signInAction, signingIn] = useActionState<AuthFormState, FormData>(signIn, {});
  const [signUpState, signUpAction, signingUp] = useActionState<AuthFormState, FormData>(signUp, {});
  const state = mode === "signin" ? signInState : signUpState;
  const pending = mode === "signin" ? signingIn : signingUp;

  return (
    <div className="flex flex-col gap-6">
      <div className="auth-enter flex flex-col gap-1" style={delay(400)}>
        <h2 className="font-display text-2xl font-semibold text-white">
          {mode === "signin" ? "Bon retour" : "Commencer l'ascension"}
        </h2>
        <p className="text-sm text-white/65">
          {mode === "signin" ? "Retrouvez votre progression là où vous l'avez laissée." : "Créez votre compte en quelques secondes."}
        </p>
      </div>

      {accountDeleted && (
        <p role="status" className="rounded-xl bg-emerald-400/15 p-3 text-sm text-emerald-200">
          Votre compte et toutes vos données ont été supprimés.
        </p>
      )}

      <div role="tablist" aria-label="Choix du formulaire" className="auth-tabs auth-enter" data-mode={mode} style={delay(480)}>
        <span className="auth-tabs__pill" aria-hidden="true" />
        {(["signin", "signup"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}>
            {m === "signin" ? "Se connecter" : "Créer un compte"}
          </button>
        ))}
      </div>

      <form action={mode === "signin" ? signInAction : signUpAction} className="flex flex-col gap-3.5">
        <input type="hidden" name="suite" value={suite} />
        <label className="auth-field auth-enter gap-3 px-4" style={delay(560)}>
          <Icon name="mail" />
          <span className="sr-only">E-mail</span>
          <input name="email" type="email" autoComplete="email" required placeholder="Adresse e-mail" />
        </label>
        <label className="auth-field auth-enter gap-3 pl-4 pr-1.5" style={delay(640)}>
          <Icon name="lock" />
          <span className="sr-only">Mot de passe</span>
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={mode === "signup" ? 10 : undefined}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            placeholder={mode === "signup" ? "Mot de passe (10 caractères min.)" : "Mot de passe"}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            aria-pressed={showPassword}
            className="grid size-11 place-items-center rounded-xl text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Icon name={showPassword ? "eye-off" : "eye"} />
          </button>
        </label>

        <div aria-live="polite" className="min-h-5 text-sm">
          {state.error && <p className="text-[#ffb4b4]">{state.error}</p>}
          {state.info && <p className="text-emerald-200">{state.info}</p>}
        </div>

        <button type="submit" disabled={pending} className="auth-submit auth-enter" style={delay(720)}>
          {pending ? (
            <>
              <span className="auth-spinner" aria-hidden="true" />
              <span>Un instant…</span>
            </>
          ) : (
            <>
              <span>{mode === "signin" ? "Se connecter" : "Créer mon compte"}</span>
              <Icon name="arrow" />
            </>
          )}
        </button>
      </form>

      <p className="auth-enter flex items-center justify-center gap-2 text-xs text-white/55" style={delay(800)}>
        <Icon name="lock" />
        Vos données restent privées.
      </p>
    </div>
  );
}
