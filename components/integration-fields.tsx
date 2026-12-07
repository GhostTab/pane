"use client";

import { useEffect, useRef, useState } from "react";
import { detectIntegration, displayModes, integrations, type Integration, type LinkMetadata } from "@/lib/integrations";
import type { PaneItem } from "@/lib/pane";
import { IntegrationBadge } from "./integration-icon";
import { IntegrationCard } from "./integration-card";
import { Icon } from "./ui";

const choices = Object.keys(integrations) as Integration[];
const displayNames = { compact: "Compact card", featured: "Featured card", artwork: "Artwork card", embed: "Native embed" };

export function IntegrationFields({ item, onChange }: { item: PaneItem; onChange: (change: Partial<PaneItem>) => void }) {
  const found = detectIntegration(item.url, "localhost");
  const [preferred, setPreferred] = useState<Integration | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  const address = useRef<HTMLInputElement>(null);
  const latest = useRef({ item, onChange });
  useEffect(() => { latest.current = { item, onChange }; }, [item, onChange]);
  useEffect(() => () => request.current?.abort(), []);

  const platform = preferred ?? found?.platform ?? "website";
  const brand = integrations[platform];
  const display = item.display ?? (found?.thumbnail ? "featured" : "compact");
  const results = choices.filter((key) => {
    const entry = integrations[key];
    return `${entry.name} ${entry.description} ${entry.types}`.toLowerCase().includes(query.trim().toLowerCase());
  });

  async function fetchPreview() {
    if (!found || busy) return;
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/pane/link-preview", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: found.url }), signal: controller.signal,
      });
      const metadata = await response.json() as LinkMetadata;
      if (controller.signal.aborted) return;
      if (!response.ok || !Object.keys(metadata).length) {
        setStatus("No public preview was available. Your link still works as a card.");
        return;
      }
      const current = latest.current;
      if (current.item.url !== item.url) return;
      current.onChange({ metadata, ...(!current.item.title.trim() && metadata.title && { title: metadata.title.slice(0, 70) }) });
      setStatus(metadata.unavailable ? "The provider could not find this content. The card still links to it." : "Preview details updated.");
    } catch {
      if (!controller.signal.aborted) setStatus("Couldn’t load preview details. You can enter them yourself.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <>
    <div className="integration-editor">
      <button type="button" className="integration-picker-trigger" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
        <IntegrationBadge platform={platform}/>
        <span><strong>{brand.name}</strong><small>{!preferred && found ? found.type : "Choose an integration"}</small></span>
        <Icon name="down" size={16}/>
      </button>
      {choosing && <div className="integration-picker">
        <label className="content-detail-field"><span>Search integrations</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="YouTube, playlists, repositories…"/></label>
        <div className="integration-picker-grid" role="group" aria-label="Platforms">
          {results.map((key) => <button type="button" className="integration-option" key={key} aria-pressed={key === platform} onClick={() => {
            setPreferred(key);
            setChoosing(false);
            setQuery("");
            address.current?.focus();
          }}>
            <span className="integration-option-top"><IntegrationBadge platform={key}/>{key === platform && <Icon name="check" size={15}/>}</span>
            <strong>{integrations[key].name}</strong><span>{integrations[key].description}</span><small>{integrations[key].types}</small>
          </button>)}
        </div>
        {!results.length && <p className="integration-editor-note">No integrations match that search.</p>}
      </div>}
      <label className="content-detail-field"><span>{brand.name} URL</span>
        <input ref={address} inputMode="url" spellCheck={false} autoCapitalize="none" maxLength={2048} placeholder={brand.example} value={item.url}
          onChange={(event) => {
            request.current?.abort();
            setBusy(false);
            setStatus("");
            const url = event.target.value;
            if (detectIntegration(url)) setPreferred(null);
            onChange({ url, metadata: undefined, ...(item.display === "artwork" && detectIntegration(url)?.platform !== "spotify" && { display: undefined }) });
          }}/>
      </label>
      {preferred && found && preferred !== found.platform && <p className="integration-editor-note">This URL is from {integrations[found.platform].name}. Paste a {brand.name} URL to change platforms.</p>}
      {item.url.trim() && !found && <p className="integration-editor-note">Enter a valid website URL.</p>}
      {found && <div className="integration-editor-meta">
        <span>{integrations[found.platform].name} · {found.type}</span>
        <button type="button" className="integration-meta-button" disabled={busy} onClick={fetchPreview}>{busy ? "Fetching…" : "Fetch preview details"}</button>
      </div>}
      <p className="integration-editor-note" role="status">{status}</p>
    </div>
    {found && <div className="integration-editor">
      <h3>Display</h3>
      <div className="integration-display-options" role="group" aria-label="Link display">
        {displayModes.filter((mode) => mode !== "artwork" || found.platform === "spotify").map((mode) => <button key={mode} type="button" className="integration-display-option" data-mode={mode} aria-pressed={mode === display}
          disabled={mode === "embed" && !found.player} onClick={() => onChange({ display: mode })}>
          <span className="integration-display-diagram" aria-hidden="true"><i/><b/><em/></span>{displayNames[mode]}
        </button>)}
      </div>
      {!found.player && <p className="integration-editor-note">This URL can be displayed as a card.</p>}
      {display !== "embed" && <fieldset className="collection-layout-field">
        <legend>Card corners</legend>
        <div className="studio-setting-options">
          <button type="button" aria-pressed={!item.rounding} onClick={() => onChange({ rounding: undefined })}>Theme default</button>
          <button type="button" aria-pressed={item.rounding === "pill"} onClick={() => onChange({ rounding: "pill" })}>Extra rounded</button>
        </div>
      </fieldset>}
      {display === "embed" && found.platform === "youtube" && found.thumbnail && <label className="content-detail-field">
        <span>Start time in seconds</span><input type="number" min={0} max={86400} inputMode="numeric" value={item.startAt ?? ""} placeholder="0"
          onChange={(event) => onChange({ startAt: event.currentTarget.value === "" ? undefined : Math.max(0, Math.min(86400, Math.trunc(Number(event.currentTarget.value)))) })}/>
      </label>}
      {display === "embed" && found.platform === "soundcloud" && <label className="content-visibility">
        <span>Show artwork in the player</span><input type="checkbox" checked={item.artwork !== false} onChange={(event) => onChange({ artwork: event.target.checked })}/>
      </label>}
      <div className="integration-editor-preview profile" aria-label="Link preview">
        <IntegrationCard key={item.url} item={item}/>
      </div>
    </div>}
  </>;
}
