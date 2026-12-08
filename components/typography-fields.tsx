"use client";

import { useEffect, useState } from "react";
import { fontLibrary, fontStack, fontStylesheet, type FontName, type Typography } from "@/lib/presentation";
import { Icon } from "./ui";

const names = Object.keys(fontLibrary) as FontName[];
const recommended: FontName[] = ["Inter", "DM Sans", "Space Grotesk", "Playfair Display", "Instrument Serif", "JetBrains Mono"];
const categories = [...new Set(Object.values(fontLibrary).map(([category]) => category))];
const recentKey = "pane-recent-fonts";
const pageSize = 6;

export function TypographyFields({ value = {}, onChange, legend, color = false }: {
  value?: Typography; onChange: (value: Typography | undefined) => void; legend: string; color?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Recommended");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<FontName[]>([]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(recentKey) ?? "[]");
        if (Array.isArray(saved)) setRecent(saved.filter((font) => typeof font === "string" && Object.hasOwn(fontLibrary, font)).slice(0, 5));
      } catch { /* Font selection still works without storage. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const search = query.trim().toLowerCase();
  const catalog = category === "Recommended" && !search ? recommended : names;
  const filtered = catalog.filter((font) => (category === "Recommended" || category === "All" || fontLibrary[font][0] === category) && font.toLowerCase().includes(search));
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const pageCount = Math.ceil(filtered.length / pageSize);
  function select(family: FontName) {
    onChange({ ...value, family });
    const next = [family, ...recent.filter((font) => font !== family)].slice(0, 5);
    setRecent(next);
    try { localStorage.setItem(recentKey, JSON.stringify(next)); } catch { /* Optional convenience. */ }
  }
  return <fieldset className="pane-custom-fields">
    <legend>{legend}</legend>
    <details className="pane-font-picker" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary style={value.family ? { fontFamily: fontStack(value.family) } : undefined}>{value.family ?? "Theme default"}</summary>
      <div className="pane-font-panel">
        <label>Search fonts<input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search by name"/></label>
        <div className="studio-setting-options pane-font-categories" role="group" aria-label="Font category">
          {["Recommended", "All", ...categories].map((entry) => <button key={entry} type="button" aria-pressed={category === entry} onClick={() => {
            setCategory(entry);
            setPage(0);
          }}>{entry}</button>)}
        </div>
        {open && (visible.length > 0 || recent.length > 0) && (
          <link rel="stylesheet" href={fontStylesheet([...visible, ...recent])}/>
        )}
        {recent.length > 0 && <div><span>Recently used</span><div className="studio-setting-options">
          {recent.map((font) => <button type="button" key={font} style={{ fontFamily: fontStack(font) }} aria-pressed={value.family === font} onClick={() => select(font)}>{font}</button>)}
        </div></div>}
        <div className="pane-font-grid">
          {visible.map((font) => <button type="button" key={font} style={{ fontFamily: fontStack(font) }} aria-pressed={value.family === font} onClick={() => select(font)}>{font}</button>)}
        </div>
        {!visible.length && <span>No matching fonts.</span>}
        {pageCount > 1 && <nav className="pane-font-pagination" aria-label={`${legend} font pages`}>
          <button type="button" aria-label="Previous font page" disabled={page === 0} onClick={() => setPage(page - 1)}><Icon name="back" size={16}/></button>
          <span aria-live="polite">{page + 1} / {pageCount}</span>
          <button type="button" aria-label="Next font page" disabled={page + 1 >= pageCount} onClick={() => setPage(page + 1)}><Icon name="arrow" size={16}/></button>
        </nav>}
      </div>
    </details>
    <details className="pane-font-advanced">
      <summary>Advanced</summary>
      <div className="pane-custom-grid">
      {([["weight", "Weight", 100, 900, 100, 600], ["size", "Size (px)", 10, 80, 1, legend === "Headings" ? 30 : 14],
        ["tracking", "Letter spacing (px)", -5, 12, .1, 0], ["leading", "Line height", .85, 2.5, .05, 1.4]] as const).map(([key, label, min, max, step, fallback]) =>
        <label key={key}>{label} <output>{value[key] ?? "Theme"}</output><input type="range" step={step} min={min} max={max} value={value[key] ?? fallback}
          onChange={(event) => onChange({ ...value, [key]: event.target.valueAsNumber })}/></label>)}
      {color && <label>Text color<input type="color" value={value.color ?? "#222222"} onChange={(event) => onChange({ ...value, color: event.target.value })}/></label>}
      </div>
      {Object.values(value).some((field) => field !== undefined) &&
        <button type="button" className="plain-button" onClick={() => onChange(undefined)}>Reset to theme</button>}
    </details>
  </fieldset>;
}
