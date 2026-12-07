"use client";

import { useId, useState } from "react";
import { roles, uploadImage, type Pane, type PaneLink } from "@/lib/pane";
import { Icon, ProfileImage } from "./ui";
import { Platform } from "./profile";
import { AvatarCrop } from "./avatar-crop";

export function ImageField({ value, name, cover = false, onChange, onBusy, onPreview }: {
  value: string; name: string; cover?: boolean; onChange: (value: string) => void; onBusy?: (busy: boolean) => void;
  onPreview?: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const hint = useId();
  const inputId = `${hint}-input`;
  const label = cover ? "Cover image" : "Profile photo";

  async function choose(file?: File) {
    if (!file || busy) return;
    setError("");
    if (!cover) {
      if (file.size > 12 * 1024 * 1024 || (file.type && !file.type.startsWith("image/")) || /svg/i.test(file.type) || /\.svgz?$/i.test(file.name)) {
        setError("Choose a JPG, PNG, or other photo under 12 MB.");
        return;
      }
      setCropFile(file);
      return;
    }
    setBusy(true);
    onBusy?.(true);
    const previewUrl = file.size <= 12 * 1024 * 1024 && /^image\/(?!svg)/i.test(file.type) && !/\.svgz?$/i.test(file.name)
      ? URL.createObjectURL(file) : "";
    try {
      if (previewUrl) onPreview?.(previewUrl);
      onChange(await uploadImage(file, cover ? 1000 : 360));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Choose a different photo and try again.");
    } finally {
      if (previewUrl) {
        onPreview?.("");
        URL.revokeObjectURL(previewUrl);
      }
      setBusy(false);
      onBusy?.(false);
    }
  }

  return <div className="image-field">
    <div className="image-field-row" data-dragging={dragging} data-busy={busy}
      onDragOver={(event) => { if (Array.from(event.dataTransfer.types).includes("Files")) { event.preventDefault(); setDragging(!busy); } }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
      onDrop={(event) => { event.preventDefault(); setDragging(false); void choose(event.dataTransfer.files[0]); }}>
      <label className="image-field-summary" htmlFor={inputId}>
        {cover ? (
          <span className="image-tile">
            {value ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value} alt="" width={96} height={58}/>
            ) : <Icon name="image" size={23}/>}
          </span>
        ) : value ? <ProfileImage source={value} name={name} className="image-field-avatar" width={144}/>
          : <span className="image-field-avatar image-field-placeholder" aria-hidden="true"><Icon name="user" size={24}/></span>}
        <span className="image-field-copy">
          <strong>{label}</strong>
          <small id={hint} className="image-field-hint" role="status">{busy ? "Preparing imageâ€¦" : dragging ? "Drop to upload" : value ? "Shown on your Pane" : "Images up to 12 MB"}</small>
        </span>
      </label>
      <label className="btn btn--primary image-field-action" data-busy={busy}>
        <Icon name="plus" size={16}/>{value ? "Replace" : cover ? "Upload cover" : "Upload photo"}
        <input id={inputId} type="file" aria-label={`${value ? "Replace" : "Upload"} ${label.toLowerCase()}`} aria-describedby={hint} accept="image/*" disabled={busy} onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          void choose(file);
        }}/>
      </label>
    </div>
    {value && <button className="plain-button image-field-remove" type="button" onClick={() => { setError(""); onChange(""); }} disabled={busy}>{cover ? "Remove cover" : "Remove photo"}</button>}
    {error && <span className="form-error" role="alert">{error}</span>}
    {cropFile && <AvatarCrop file={cropFile} onCancel={() => setCropFile(null)} onApply={(photo) => { onChange(photo); setCropFile(null); }}/>} 
  </div>;
}

export function addLink(links: PaneLink[], title = "") {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [...links, { id, title, url: "" }];
}

export function LinksFields({ pane, onChange, removable = true, compact = false }: { pane: Pane; onChange: (links: PaneLink[]) => void; removable?: boolean; compact?: boolean }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  function createLink(title = "") {
    const links = addLink(pane.links, title);
    onChange(links);
    const id = links[links.length - 1].id;
    setExpanded(id);
    requestAnimationFrame(() => document.getElementById(`link-${id}-${title ? "url" : "title"}`)?.focus());
  }

  function move(index: number, offset: number) {
    const next = [...pane.links];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChange(next);
  }
  return <div className="link-fields">
    {pane.links.length < 24 && <div className="link-add">
      <button className="btn btn--secondary" type="button" onClick={() => createLink()}><Icon name="plus" size={17}/>Add a link</button>
      {!pane.links.length && <div className="suggested-links" aria-label="Suggested links">
        {roles[pane.role].links.map((title) => <button className="plain-button" key={title} type="button" onClick={() => createLink(title)}>{title}<Icon name="plus" size={13}/></button>)}
      </div>}
    </div>}
    {pane.links.map((link, index) => {
      const update = (field: "title" | "url", value: string) => onChange(pane.links.map((current) => current.id === link.id ? { ...current, [field]: value } : current));
      return <div className={compact ? "studio-link-card" : undefined} key={link.id}>
        {compact && <button type="button" className="studio-link-summary" aria-expanded={expanded === link.id} aria-controls={`link-fields-${link.id}`} onClick={() => setExpanded(expanded === link.id ? null : link.id)}>
          <span className="link-field-platform"><Platform url={link.url}/></span>
          <span><strong>{link.title || "New link"}</strong><small>{link.url || "Add a URL"}</small></span>
          <Icon name={expanded === link.id ? "up" : "down"} size={17}/>
        </button>}
      <fieldset className="link-fields-row" id={`link-fields-${link.id}`} hidden={compact && expanded !== link.id}>
        <legend className="sr-only">Link {index + 1}</legend>
        <div className="link-field-platform"><Platform url={link.url}/></div>
        <div className="link-field-inputs">
          <input id={`link-${link.id}-title`} aria-label={`Link ${index + 1} title`} value={link.title} placeholder="Link title" maxLength={70} onInput={(event) => update("title", event.currentTarget.value)}/>
          <input id={`link-${link.id}-url`} aria-label={`Link ${index + 1} URL`} value={link.url} placeholder="https://â€¦" type="text" inputMode="url" maxLength={2048} onInput={(event) => update("url", event.currentTarget.value)}/>
        </div>
        {removable && <div className="link-field-actions">
          <button className="icon-button" type="button" aria-label={`Move link ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}><Icon name="up" size={16}/></button>
          <button className="icon-button" type="button" aria-label={`Move link ${index + 1} down`} disabled={index === pane.links.length - 1} onClick={() => move(index, 1)}><Icon name="down" size={16}/></button>
          <button className="icon-button" type="button" aria-label={`Remove link ${index + 1}`} onClick={() => onChange(pane.links.filter((item) => item.id !== link.id))}><Icon name="trash" size={16}/></button>
        </div>}
      </fieldset></div>;
    })}
  </div>;
}

