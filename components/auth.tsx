"use client";

import { useActionState } from "react";
import Link from "next/link";
import { accountAction, recoveryAction } from "@/app/account-action";
import { Action, Brand, Icon } from "./ui";
import { PasswordField } from "./password-field";
import { BrowserBar, Profile } from "./profile";
import { examples } from "@/lib/examples";

const copy = {
  signin: ["Sign in to Pane", "Pick up where you left off in Studio.", "Sign in", "/signin"],
  signup: ["Create your account", "Start with an email and password. You’ll set up your page next.", "Create account", "/start"],
  recovery: ["Reset your password", "Enter your account email to request a password reset link.", "Send reset link", "/reset-password"],
  update: ["Choose a new password", "Open your reset link in the same browser where you requested it.", "Save new password", "/reset-password/new"],
} as const;

export function Auth({ mode, initialError }: { mode: keyof typeof copy; initialError?: string }) {
  const create = mode === "signup";
  const [title, description, button, path] = copy[mode];
  const action = mode === "recovery" || mode === "update" ? recoveryAction.bind(null, mode === "update") : accountAction.bind(null, create);
  const [{ error, confirmationRequired, sent }, submit, busy] = useActionState(action, { error: initialError }, path);
  return <div className="auth-shell" data-auth-mode={mode}>
    <div className="auth-side">
      <header className="flow-header">
        <a className="skip-link" href="#main">Skip to form</a>
        <Brand/>
        <Action href={mode === "signin" ? "/start" : "/signin"} secondary>{mode === "signin" ? "Create an account" : "Sign in"}</Action>
      </header>
      <main id="main" className="auth-main" data-enter="">
        <Icon name="link" size={30}/>
        <h1>{title}</h1>
        <p>{description}</p>
        {sent ? <p role="status">{mode === "update" ? <>Password updated. <Link href="/signin">Sign in</Link> with your new password.</> : "If there’s a Pane account for that email, you’ll receive a reset link."}</p> : confirmationRequired ? <p role="status">Check your email to confirm your account, then <Link href="/signin">sign in</Link>.</p> : <form className="auth-form" action={submit} aria-busy={busy}>
          {mode !== "update" && <label>Email address<input type="email" autoComplete="email" name="email" placeholder="you@example.com" required maxLength={254}/></label>}
          {mode === "update" ? <><PasswordField label="New password" isNew/><PasswordField label="Confirm new password" name="confirmPassword" isNew/></> : mode !== "recovery" && <PasswordField isNew={create}/>}
          {mode === "signin" && <Link className="auth-recovery m-link" href="/reset-password">Forgot password?</Link>}
          {mode === "update" && <Link className="auth-recovery m-link" href="/reset-password">Request a new reset link</Link>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn--primary" type="submit" disabled={busy}>{busy ? "Please wait…" : button}<Icon name="arrow" size={17}/></button>
        </form>}
      </main>
      <div className="auth-foot"><Link className="m-link" href="/#examples">See what you can make <Icon name="upRight" size={14}/></Link></div>
    </div>
    <aside className="auth-art" aria-label="Blender Studio example Pane">
      <div className="auth-orbit" aria-hidden="true"/>
      <div className="app-frame auth-preview" data-visual="app">
        <BrowserBar slug={examples[0].slug}/>
        <Profile pane={examples[0]} compact/>
      </div>
    </aside>
  </div>;
}
