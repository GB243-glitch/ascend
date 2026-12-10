"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/routes";

export type AuthFormState = { error?: string; info?: string };

const NOT_CONFIGURED = "La connexion n'est pas encore configurée sur ce serveur.";

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

export async function signIn(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONFIGURED };
  const { email, password } = readCredentials(formData);
  if (!email || !password) return { error: "Saisissez votre e-mail et votre mot de passe." };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "E-mail ou mot de passe incorrect." };
  redirect(safeNextPath(String(formData.get("suite") ?? "")));
}

export async function signUp(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONFIGURED };
  const { email, password } = readCredentials(formData);
  if (!email) return { error: "Saisissez votre e-mail." };
  if (password.length < 10) return { error: "Choisissez un mot de passe d'au moins 10 caractères." };

  const origin = (await headers()).get("origin") ?? "";
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) return { error: "Impossible de créer le compte. Vérifiez l'e-mail ou réessayez plus tard." };
  return { info: "Compte créé. Ouvrez le lien reçu par e-mail pour confirmer votre adresse." };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/connexion");
}
