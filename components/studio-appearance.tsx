"use client";

import type { CSSProperties, ReactNode } from "react";
import { appearanceOptions, themes, type Appearance, type Pane, type Theme } from "@/lib/pane";
import { Icon, type Glyph } from "./ui";
import { TypographyFields } from "./typography-fields";

function SettingRow({ label, value, icon, children }: { label: string; value?: string; icon: ReactNode; children: ReactNode }) {
  return <details className="studio-setting" name="studio-customization">
    <summary>
      <span className="studio-setting-icon" aria-hidden="true">{icon}</span>
      <span className="studio-setting-label">{label}</span>
      {value && <span className="studio-setting-value">{value}</span>}
      <span className="studio-setting-chevron"><Icon name="down" size={15}/></span>
    </summary>
    <div className="studio-setting-body">{children}</div>
  </details>;
}

const captions: Record<string, string> = {
  none: "Off", default: "Pane Sans", serif: "Serif", mono: "Mono", solid: "Solid",
  gradient: "Gradient", grain: "Grain", rounded: "Rounded", pill: "Pill", square: "Square",
  line: "Outline", soft: "Soft", rise: "Rise", lift: "Lift", drift: "Drift", smooth: "Smooth",
};

const designRows = [
  ["background", "Background", "image"], ["buttons", "Buttons", "grid"],
  ["font", "Typography", "edit"], ["border", "Borders", "desktop"], ["shadow", "Shadows", "eye"],
] as const;
const effectRows = [
  ["entrance", "Entrance", "arrow"], ["hover", "Card hover", "up"],
  ["ambient", "Animated background", "spark"], ["scroll", "Section scrolling", "down"],
] as const;

export function StudioAppearance({ pane, effects, update }: { pane: Pane; effects: boolean; update: (change: Partial<Pane>) => void }) {
  const appearance = pane.appearance ?? {};
  const theme = themes[pane.theme];
  const colors = (["ground", "ink", "surface"] as const).map((key, index) => appearance[key] ?? theme.colors[index]);
  const hasCustomColors = colors.some((color, index) => color !== theme.colors[index]);
  function setAppearance(change: Appearance) {
    update({ appearance: { ...appearance, ...change } });
  }
  function options(key: keyof typeof appearanceOptions, label: string, icon: Glyph) {
    const selected = appearance[key];
    const fallback = key === "background" ? "Theme default" : captions[appearanceOptions[key][0]];
    return <SettingRow key={key} label={label} value={selected ? captions[selected] : fallback} icon={<Icon name={icon} size={17}/>}>
      <div className="studio-setting-options" role="group" aria-label={label}>
        {key === "background" && <button type="button" aria-pressed={!selected} onClick={() => setAppearance({ background: undefined })}>Theme default</button>}
        {appearanceOptions[key].map((option) => (
          <button key={option} type="button" aria-pressed={option === (selected ?? (key === "background" ? undefined : appearanceOptions[key][0]))}
            onClick={() => setAppearance({ [key]: option })}>{captions[option]}</button>
        ))}
      </div>
    </SettingRow>;
  }
  if (effects) return <div className="studio-appearance">
    <div className="studio-section-heading"><h2>Effects</h2></div>
    <div className="studio-setting-list">{effectRows.map(([key, label, icon]) => options(key, label, icon))}</div>
  </div>;

  return <div className="studio-appearance">
    <div className="studio-section-heading"><h2>Design</h2></div>
    <SettingRow label="Theme" value={hasCustomColors ? "Custom" : theme.name}
      icon={<span className="studio-setting-theme" style={{ background: colors[0], color: colors[1] }}>Aa</span>}>
      <div className="theme-options" role="group" aria-label="Theme">
        {(Object.keys(themes) as Theme[]).map((name) => {
          const [ground, ink, surface] = themes[name].colors;
          return <button type="button" className="theme-option" key={name}
            aria-pressed={name === pane.theme && !hasCustomColors}
            style={{ "--swatch-bg": ground, "--swatch-ink": ink, "--swatch-surface": surface } as CSSProperties}
            onClick={() => update({ theme: name, appearance: { ...appearance, ground: undefined, ink: undefined, surface: undefined } })}>
            <span className="theme-thumb" aria-hidden="true"><b>Aa</b><i/><i/>{name === pane.theme && !hasCustomColors && <span><Icon name="check" size={12}/></span>}</span>
            <span>{themes[name].name}</span>
          </button>;
        })}
      </div>
    </SettingRow>
    <h3 className="studio-setting-group-heading">Customize</h3>
    <div className="studio-setting-list">
      {designRows.slice(0, 2).map(([key, label, icon]) => options(key, label, icon))}
      <SettingRow label="Typography" value={appearance.heading?.family ?? appearance.body?.family ?? "Theme default"} icon={<Icon name="edit" size={17}/>}>
        <TypographyFields legend="Headings" value={appearance.heading} onChange={(heading) => setAppearance({ heading })}/>
        <TypographyFields legend="Body" value={appearance.body} onChange={(body) => setAppearance({ body })}/>
      </SettingRow>
      <SettingRow label="Colors" value={hasCustomColors ? "Custom" : "Theme colors"} icon={<span className="studio-setting-palette">
        {colors.map((color, index) => <i key={index} style={{ background: color }}/>)}
      </span>}>
        <div className="studio-color-list">
          {(["ground", "ink", "surface"] as const).map((key, index) => <label key={key} className="studio-color-row">
            <span>{["Page", "Text", "Cards"][index]}</span><code>{colors[index].toUpperCase()}</code>
            <input type="color" value={colors[index]} onChange={(event) => setAppearance({ [key]: event.target.value })}/>
          </label>)}
        </div>
      </SettingRow>
      {designRows.slice(3).map(([key, label, icon]) => options(key, label, icon))}
    </div>
  </div>;
}
