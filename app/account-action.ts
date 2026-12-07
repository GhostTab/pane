"use server";

import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { submitAccount } from "@/lib/account-form";
import { supabaseServer } from "@/lib/supabase";

type AccountState = { error?: string; confirmationRequired?: boolean; sent?: boolean };

export async function accountAction(create: boolean, _state: AccountState, form: FormData): Promise<AccountState> {
  const result = await submitAccount(create ? "signup" : "signin", form.get("email"), form.get("password"));
  if (result.error || result.confirmationRequired) return result;
  redirect("/studio");
}

export async function recoveryAction(update: boolean, _state: AccountState, form: FormData): Promise<AccountState> {
  const client = process.env.PANE_AUTH_PROVIDER === "local" ? null : await supabaseServer();
  if (update) {
    const password = form.get("password");
    if (typeof password !== "string" || password.length < 8 || password.length > 128) return { error: "Choose a password with 8–128 characters." };
    if (password !== form.get("confirmPassword")) return { error: "The passwords don’t match." };
    const jar = await cookies();
    const recovery = jar.get("pane_recovery")?.value;
    const user = recovery && client ? (await client.auth.getUser()).data.user : null;
    if (!client || !user || recovery !== user.id) return { error: "Open a valid reset link in this browser. You can request a new one below." };
    const { error } = await client.auth.updateUser({ password });
    if (error) return { error: error.message };
    jar.delete("pane_recovery");
    await client.auth.signOut({ scope: "local" });
    return { sent: true };
  }

  const address = form.get("email");
  const email = typeof address === "string" ? address.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { error: "Enter a valid email address." };
  if (!client) return { error: "Password reset by email requires Supabase Auth." };
  const request = await headers();
  const origin = process.env.PANE_SITE_URL || `${request.get("x-forwarded-proto") || "http"}://${request.get("x-forwarded-host") || request.get("host")}`;
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: new URL("/reset-password/confirm", origin).href });
  return error ? { error: "The reset email couldn’t be sent. Wait a moment and try again." } : { sent: true };
}
