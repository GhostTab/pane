"use client";

import { cardChoices, cardNumbers, type CardStyle } from "@/lib/presentation";
import type { PaneItem } from "@/lib/pane";
import { detectIntegration } from "@/lib/integrations";
import { TypographyFields } from "./typography-fields";

const labels: Record<string, string> = {
  glass: "Glassmorphism", frosted: "Frosted glass", shadow: "Soft shadow", image: "Image background",
};

export function CardAppearanceFields({ item, onChange }: { item: PaneItem; onChange: (style?: CardStyle) => void }) {
  const style = item.style ?? {};
  const standalone = item.kind === "image" || item.kind === "video";
  const link = item.kind === "link" || item.kind === "social";
  const embedded = link && item.display === "embed";
  const detected = link ? detectIntegration(item.url) : null;
  const youtube = embedded && detected?.platform === "youtube";
  const media = standalone || link && detected?.platform !== "spotify" &&
    (item.display === "featured" || !item.display && Boolean(detected?.thumbnail));
  const glass = style.surface === "glass" || style.surface === "frosted";
  function update(change: Partial<CardStyle>) { onChange({ ...style, ...change }); }
  function options(key: keyof typeof cardChoices, label: string, inherit = "Theme default") {
    return <fieldset className="pane-custom-fields">
      <legend>{label}</legend>
      <div className="studio-setting-options">
        <button type="button" aria-pressed={style[key] === undefined} onClick={() => update({ [key]: undefined })}>{inherit}</button>
        {cardChoices[key].map((value) => <button type="button" key={value} aria-pressed={style[key] === value} onClick={() => update({ [key]: value })}>{labels[value] ?? value}</button>)}
      </div>
    </fieldset>;
  }
  function slider(key: keyof typeof cardNumbers, label: string, fallback: number) {
    const [min, max] = cardNumbers[key];
    return <label>{label} <output>{style[key] ?? fallback}</output><input type="range" min={min} max={max} value={style[key] ?? fallback} onChange={(event) => update({ [key]: event.target.valueAsNumber })}/></label>;
  }
  function color(key: "color" | "tint" | "endColor", label: string, fallback: string) {
    return <label>{label}<input type="color" value={style[key] ?? fallback} onChange={(event) => update({ [key]: event.target.value })}/></label>;
  }
  function url(key: "backgroundImage" | "thumbnail" | "icon", label: string) {
    return <label className="content-detail-field"><span>{label}</span><input inputMode="url" placeholder="https://" maxLength={2048} value={style[key] ?? ""} onChange={(event) => update({ [key]: event.target.value || undefined })}/></label>;
  }
  function toggle(key: "hideLabel" | "showDescription" | "controls" | "autoplay" | "loop", label: string, fallback = false) {
    return <label className="content-visibility"><span>{label}</span><input type="checkbox" checked={style[key] ?? fallback} onChange={(event) => update({ [key]: event.target.checked })}/></label>;
  }

  return <details className="studio-setting pane-card-settings">
    <summary>Card appearance</summary>
    <div className="studio-setting-body pane-card-controls">
      {embedded ? <p className="integration-editor-note">The provider controls how its player looks.</p> : <>
        {options("surface", "Surface")}{options("size", "Card size")}
        {options("align", "Text alignment")}
        <div className="pane-custom-grid">
          {slider("radius", "Corner radius", 13)}{slider("padding", "Padding", media ? 0 : 12)}
          {slider("opacity", "Card opacity", 100)}{slider("borderOpacity", "Border opacity", 18)}
          {slider("shadow", "Shadow", style.surface === "shadow" ? 24 : 0)}
          {glass && <>{slider("blur", "Backdrop blur", style.surface === "frosted" ? 24 : 12)}{slider("tintOpacity", "Tint opacity", 64)}{color("tint", "Tint", "#eef1ff")}</>}
          {["solid", "custom", "gradient"].includes(style.surface ?? "") && color("color", "Background", "#263047")}
          {style.surface === "gradient" && color("endColor", "Gradient end", "#6076a5")}
        </div>
        {style.surface === "image" && url("backgroundImage", "Background image URL")}
        {(item.kind === "video" || link && detected?.platform !== "spotify") && url("thumbnail", item.kind === "video" ? "Poster URL" : "Thumbnail URL")}
        {link && <>
          {url("icon", "Custom icon URL")}{options("iconStyle", "Icon style")}{options("iconPosition", "Icon position")}
          <div className="pane-custom-grid">{slider("iconSize", "Icon size", 32)}</div>
          {toggle("hideLabel", "Hide label")}{toggle("showDescription", "Show description")}
        </>}
        {(item.kind === "text" || standalone || link) && <TypographyFields legend="Card text" value={style.text} onChange={(text) => update({ text })} color/>}
      </>}
      {media && <>
        {options("presentation", "Media presentation", "Default")}
        {options("ratio", "Aspect ratio", "Original")}
        {options("fit", "Image fit", "Automatic")}
        <div className="pane-custom-grid">{slider("focalX", "Horizontal focal point", 50)}{slider("focalY", "Vertical focal point", 50)}
          {style.presentation === "overlay" && slider("overlay", "Overlay strength", 65)}</div>
        {style.presentation === "overlay" && options("placement", "Caption position", "Bottom")}
      </>}
      {(item.kind === "video" || youtube) && <>
        {toggle("autoplay", "Autoplay when allowed")}{(youtube || style.autoplay) && toggle("controls", "Playback controls", true)}{toggle("loop", "Loop video")}
      </>}
      <button type="button" className="plain-button" onClick={() => onChange(undefined)}>Reset to Theme</button>
    </div>
  </details>;
}
