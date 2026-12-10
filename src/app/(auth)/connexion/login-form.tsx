"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, signUp, type AuthFormState } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

type Mode = "signin" | "signup";

const inputClass =
  "h-11 rounded-md border border-border-strong bg-surface px-3.5 text-[15px] text-text placeholder:text-text-subtle";

export function LoginForm() {
  const [mode, setMode] = useState<Mode>("signin");
  const searchParams = useSearchParams();
  const suite = searchParams.get("suite") ?? "";
  const accountDeleted = searchParams.get("compte") === "supprime";
  const [signInState, signInAction, signingIn] = useActionState<AuthFormState, FormData>(signIn, {});
  const [signUpState, signUpAction, signingUp] = useActionState<AuthFormState, FormData>(signUp, {});
  const state = mode === "signin" ? signInState : signUpState;
  const pending = mode === "signin" ? signingIn : signingUp;

  return (
    <div className="flex flex-col gap-6">
      {accountDeleted && (
        <p role="status" className="rounded-md border border-success/40 bg-success/10 p-3 text-sm text-success">
          Votre compte et toutes vos données ont été supprimés.
        </p>
      )}
      <div role="tablist" aria-label="Choix du formulaire" className="flex w-max gap-1 rounded-lg border border-border bg-surface p-1 text-sm">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn("h-9 rounded-md px-3.5", mode === m ? "bg-elevated font-semibold text-text" : "text-text-muted")}
          >
            {m === "signin" ? "Se connecter" : "Créer un compte"}
          </button>
        ))}
      </div>

      <form action={mode === "signin" ? signInAction : signUpAction} className="flex flex-col gap-4">
        <input type="hidden" name="suite" value={suite} />
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          E-mail
          <input name="email" type="email" autoComplete="email" required className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          Mot de passe
          <input
            name="password"
            type="password"
            required
            minLength={mode === "signup" ? 10 : undefined}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            className={inputClass}
          />
          {mode === "signup" && <span className="font-normal text-text-muted">Au moins 10 caractères.</span>}
        </label>
        <div aria-live="polite" className="min-h-5 text-sm">
          {state.error && <p className="text-error">{state.error}</p>}
          {state.info && <p className="text-success">{state.info}</p>}
        </div>
        <Button type="submit" loading={pending}>
          {mode === "signin" ? "Se connecter" : "Créer mon compte"}
        </Button>
      </form>
    </div>
  );
}
