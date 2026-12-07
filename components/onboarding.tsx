"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { examples } from "@/lib/examples";
import { emptyPane, isSlug, linkUrl, roles, slugify, type Pane, type Role } from "@/lib/pane";
import { Brand, Icon } from "./ui";
import { Profile } from "./profile";
import { ImageField, LinksFields } from "./editor-fields";

const steps = ["Category", "Profile", "Links"];
const headings = ["What do you do?", "Make it yours", "Add your links"];
const descriptions = [
  "Pick the closest fit. We’ll start you with a layout and link ideas that suit what you do.",
  "Give visitors a name and a quick idea of what they’ll find here.",
  "Start with the places you want people to go. You can add more in Studio.",
];

export function Onboarding({ storageKey, initialRole }: { storageKey: string; initialRole?: Role }) {
  const router = useRouter();
  const [step, setStep] = useState(initialRole ? 1 : 0);
  const [pane, setPane] = useState<Pane>(() => emptyPane(initialRole));
  const [selected, setSelected] = useState(!!initialRole);
  const [editedSlug, setEditedSlug] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [error, setError] = useState("");
  const [restored, setRestored] = useState(false);
  const [direction, setDirection] = useState("forward");
  const editedDuringRestore = useRef(false);
  const update = (change: Partial<Pane>) => {
    editedDuringRestore.current = true;
    setPane((current) => ({ ...current, ...change }));
  };

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
        if (!editedDuringRestore.current && saved?.pane && Object.hasOwn(roles, saved.pane.role) && Array.isArray(saved.pane.links)) {
          setPane(initialRole ? { ...saved.pane, role: initialRole, layout: "classic" } : saved.pane);
          setSelected(!!initialRole || saved.selected === true);
          setEditedSlug(saved.editedSlug === true);
          if (!initialRole) setStep(saved.selected && [1, 2].includes(saved.step) ? saved.step : 0);
        }
      } catch { /* Setup still works when storage is unavailable. */ }
      if (initialRole) window.history.replaceState(window.history.state, "", "/onboarding");
      setRestored(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [storageKey, initialRole]);

  useEffect(() => {
    if (!restored) return;
    try { sessionStorage.setItem(storageKey, JSON.stringify({ pane, step, selected, editedSlug })); }
    catch { /* Keep the current step in memory. */ }
  }, [storageKey, restored, pane, step, selected, editedSlug]);

  function go(next: number) {
    setDirection(next < step ? "back" : "forward");
    setStep(next);
    setError("");
    requestAnimationFrame(() => document.getElementById("onboarding-step")?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 0) return;
    if (step < 2) {
      if (step === 1 && (!pane.name.trim() || !isSlug(pane.slug))) {
        setError("Add your name and an address using letters, numbers, or hyphens.");
        return;
      }
      go(step + 1);
      return;
    }
    const links = pane.links.filter((link) => link.title.trim() || link.url.trim());
    if (links.some((link) => !link.title.trim() || !linkUrl(link.url))) {
      setError("Give each link a title and a valid URL, or remove it for now.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/pane", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pane: { ...pane, links } }) });
      const result = await response.json().catch(() => null);
      if (response.status === 409) go(1);
      if (!response.ok) throw new Error(result?.error || "Your draft couldn’t be saved. Try again.");
      try { sessionStorage.removeItem(storageKey); } catch { /* The saved draft lives in Studio. */ }
      router.replace("/studio");
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Your draft couldn’t be saved. Try again.");
      setBusy(false);
    }
  }

  const preview = step === 0 && !selected ? examples[0] : { ...pane, avatar: avatarPreview || pane.avatar };
  return <div className="onboarding-shell">
    <header className="flow-header wrap">
      <a className="skip-link" href="#main">Skip to setup</a>
      <Brand/><span className="flow-label">Page setup</span>
    </header>
    <main id="main" className="onboarding-main wrap">
      <div className="onboarding-content" data-enter="">
        <ol className="step-track" aria-label="Setup progress">
          {steps.map((name, index) => <li key={name} aria-current={index === step ? "step" : undefined}><span>{index < step ? <Icon name="check" size={13}/> : index + 1}</span>{name}</li>)}
        </ol>
        <form onSubmit={submit} className="onboarding-form">
          <section id="onboarding-step" className="step-content" aria-labelledby="step-title" tabIndex={-1} data-direction={direction} key={step}>
            <h1 id="step-title">{headings[step]}</h1>
            <p>{descriptions[step]}</p>
            {step === 0 && <nav className="role-options" aria-label="Choose a category">
              {(Object.keys(roles) as Role[]).map((role) => <a key={role} href={`/onboarding?category=${encodeURIComponent(role)}`} className="role-option" aria-current={selected && pane.role === role ? "true" : undefined}>
                <span className="role-icon"><Icon name={roles[role].icon}/></span>
                <span><strong>{role}</strong><small>{roles[role].description}</small></span>
                <span className="role-check"><Icon name="check" size={15}/></span>
              </a>)}
            </nav>}
            {step === 1 && <div className="field-stack">
              <label>Display name<input required value={pane.name} maxLength={48} placeholder="Your name" onInput={(event) => {
                const name = event.currentTarget.value;
                update(editedSlug ? { name } : { name, slug: slugify(name) });
              }}/></label>
              <label>Page address<span className="prefixed-input"><span aria-hidden="true">/p/</span><input value={pane.slug} required maxLength={32} placeholder="your-name" autoCapitalize="none" spellCheck={false} onInput={(event) => {
                setEditedSlug(true);
                update({ slug: event.currentTarget.value.toLowerCase() });
              }}/></span><small className="page-address-hint">Use a handle like karina. Add website URLs in Links.</small></label>
              <label>Bio <span className="field-optional">Optional</span><textarea value={pane.bio} maxLength={160} rows={3} placeholder="What do you make or do?" onInput={(event) => update({ bio: event.currentTarget.value })}/></label>
              <ImageField value={avatarPreview || pane.avatar} name={pane.name} onChange={(avatar) => update({ avatar })} onBusy={setUploading} onPreview={setAvatarPreview}/>
            </div>}
            {step === 2 && <LinksFields pane={pane} onChange={(links) => update({ links })}/>}
            {error && <p className="form-error" role="alert">{error}</p>}
          </section>
          {step > 0 && <div className="form-actions">
            <a className="btn btn--secondary onboarding-preview-toggle" href="#onboarding-preview"><Icon name="phone" size={16}/>Preview</a>
            <button className="btn btn--secondary" type="button" onClick={() => go(step - 1)} disabled={busy}><Icon name="back" size={16}/>Back</button>
            <button className="btn btn--primary" type="submit" disabled={busy || uploading}>{busy ? "Saving…" : step === 2 ? "Open Studio" : "Continue"}<Icon name="arrow" size={17}/></button>
          </div>}
        </form>
      </div>
      <aside id="onboarding-preview" className="onboarding-art" aria-label="Live phone preview">
        <span className="onboarding-preview-address">/p/{isSlug(preview.slug) ? preview.slug : "your-name"}</span>
        <div className="onboarding-window studio-device studio-device--mobile app-frame" data-visual="app">
          <div className="studio-device-edge" aria-hidden="true"><span/></div>
          <div className="studio-device-content"><Profile pane={preview}/></div>
        </div>
      </aside>
    </main>
  </div>;
}
