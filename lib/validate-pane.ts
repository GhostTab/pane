import { appearanceOptions, headerLayouts, isSlug, layouts, linkUrl, roles, sectionLayouts, themes, type Appearance, type HeaderLayout, type Pane, type PaneLink, type PaneSection } from "./pane";
import { detectIntegration, displayModes, type LinkMetadata } from "./integrations";
import { cardChoices, cardNumbers, fontLibrary, type CardStyle, type Typography } from "./presentation";

function image(value: unknown) {
  return typeof value === "string" && value.length < 950_000 &&
    /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : "";
}

const bounded = (value: unknown, max: number): value is string => typeof value === "string" && value.length <= max;
const color = (value: unknown): value is string => typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
const number = (value: unknown, min: number, max: number): value is number => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

function typography(value: unknown): Typography | undefined {
  if (!value || typeof value !== "object") return;
  const source = value as Record<string, unknown>;
  const result: Typography = {};
  if (typeof source.family === "string" && Object.hasOwn(fontLibrary, source.family)) result.family = source.family as Typography["family"];
  if (color(source.color)) result.color = source.color;
  for (const [key, low, high] of [["weight", 100, 900], ["size", 10, 80], ["tracking", -5, 12], ["leading", 0.85, 2.5]] as const) {
    const raw = source[key];
    if (number(raw, low, high)) result[key] = raw;
  }
  return Object.keys(result).length ? result : undefined;
}

function cardStyle(value: unknown): CardStyle | undefined {
  if (!value || typeof value !== "object") return;
  const source = value as Record<string, unknown>;
  const result: CardStyle = {};
  for (const [key, values] of Object.entries(cardChoices)) {
    const field = source[key];
    if (typeof field === "string" && (values as readonly string[]).includes(field)) Object.assign(result, { [key]: field });
  }
  for (const [key, [min, max]] of Object.entries(cardNumbers)) {
    const field = source[key];
    if (number(field, min, max)) Object.assign(result, { [key]: field });
  }
  for (const key of ["color", "tint", "endColor"] as const) if (color(source[key])) result[key] = source[key];
  for (const key of ["backgroundImage", "thumbnail", "icon"] as const) {
    if (bounded(source[key], 2048)) {
      const url = linkUrl(source[key]);
      if (url.startsWith("https://")) result[key] = url;
    }
  }
  for (const key of ["hideLabel", "showDescription", "autoplay", "loop", "controls"] as const) {
    if (typeof source[key] === "boolean") result[key] = source[key];
  }
  const text = typography(source.text);
  if (text) result.text = text;
  return Object.keys(result).length ? result : undefined;
}

function metadata(value: unknown): LinkMetadata | undefined {
  if (!value || typeof value !== "object") return undefined;
  const source = value as Record<string, unknown>;
  const result: LinkMetadata = {};
  for (const [key, limit] of [["title", 140], ["description", 260], ["detail", 80], ["artist", 140], ["image", 2048], ["icon", 2048]] as const) {
    const field = source[key];
    if (!bounded(field, limit)) continue;
    if (key === "image" || key === "icon") {
      const url = linkUrl(field);
      if (url.startsWith("https://")) result[key] = url;
    } else result[key] = field;
  }
  if (source.unavailable === true) result.unavailable = true;
  return Object.keys(result).length ? result : undefined;
}

function parseSections(value: unknown, draft: boolean): PaneSection[] | null {
  if (!Array.isArray(value) || value.length > 20) return null;
  const ids = new Set<string>();
  const sections: PaneSection[] = [];
  for (const section of value) {
    if (!section || !bounded(section.id, 70) || !section.id || ids.has(section.id) || !bounded(section.title, 80) ||
      !sectionLayouts.includes(section.layout) || !["compact", "comfortable", "roomy"].includes(section.spacing) ||
      !["plain", "card", "outline"].includes(section.style) || !["none", "lift"].includes(section.interaction) ||
      typeof section.hidden !== "boolean" || !Array.isArray(section.items) || section.items.length > 30) return null;
    ids.add(section.id);
    const itemIds = new Set<string>();
    const items: PaneSection["items"] = [];
    for (const item of section.items) {
      if (!item || !bounded(item.id, 70) || !item.id || itemIds.has(item.id) || !bounded(item.title, 70) ||
        !bounded(item.body, 800) || !bounded(item.image, 2048) || !bounded(item.url, 2048) ||
        typeof item.hidden !== "boolean" || !["link", "social", "text", "image", "video"].includes(item.kind)) return null;
      itemIds.add(item.id);
      if (!draft && !section.hidden && !item.hidden &&
        ((["link", "social"].includes(item.kind) && (!item.title.trim() || !linkUrl(item.url))) ||
          (["image", "video"].includes(item.kind) && !linkUrl(item.image)))) return null;
      const preview = metadata(item.metadata);
      const style = cardStyle(item.style);
      items.push({ id: item.id, kind: item.kind, title: item.title, body: item.body, image: item.image, url: item.url, hidden: item.hidden,
        ...(displayModes.includes(item.display) &&
          (item.display !== "artwork" || detectIntegration(item.url)?.platform === "spotify") && { display: item.display }),
        ...(preview && { metadata: preview }),
        ...(Number.isInteger(item.startAt) && item.startAt >= 0 && item.startAt <= 86400 && { startAt: item.startAt }),
        ...(typeof item.artwork === "boolean" && { artwork: item.artwork }),
        ...(item.rounding === "pill" && { rounding: "pill" }),
        ...(style && { style }),
      });
    }
    sections.push({ id: section.id, title: section.title, layout: section.layout, spacing: section.spacing, style: section.style, interaction: section.interaction, hidden: section.hidden, items });
  }
  return sections;
}

export function parsePane(value: unknown, draft = false): Pane | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (typeof data.name !== "string" || (!draft && !data.name.trim()) || data.name.length > 48 ||
    typeof data.bio !== "string" || data.bio.length > 160 || typeof data.slug !== "string" || !isSlug(data.slug) ||
    typeof data.role !== "string" || !Object.hasOwn(roles, data.role) ||
    typeof data.theme !== "string" || !Object.hasOwn(themes, data.theme) ||
    typeof data.layout !== "string" || !Object.hasOwn(layouts, data.layout) ||
    (data.headerLayout !== undefined && (typeof data.headerLayout !== "string" || !Object.hasOwn(headerLayouts, data.headerLayout))) ||
    !Array.isArray(data.links) || data.links.length > 24) return null;

  const links: PaneLink[] = [];
  for (const item of data.links) {
    if (!item || typeof item.id !== "string" || item.id.length > 70 || typeof item.title !== "string" ||
      !item.title.trim() || item.title.length > 70 || typeof item.url !== "string" || item.url.length > 2048) return null;
    const url = linkUrl(item.url);
    if (!url || links.some((link) => link.id === item.id)) return null;
    links.push({ id: item.id, title: item.title.trim(), url });
  }
  const sections = data.sections === undefined ? undefined : parseSections(data.sections, draft);
  if (sections === null) return null;
  const appearance: Appearance = {};
  if (data.appearance && typeof data.appearance === "object") {
    const source = data.appearance as Record<string, unknown>;
    for (const [key, options] of Object.entries(appearanceOptions)) {
      const value = source[key];
      if (typeof value === "string" && (options as readonly string[]).includes(value)) Object.assign(appearance, { [key]: value });
    }
    for (const key of ["ground", "ink", "surface"] as const) {
      const value = source[key];
      if (typeof value === "string" && /^#[\da-f]{6}$/i.test(value)) appearance[key] = value;
    }
    for (const key of ["heading", "body"] as const) {
      const spec = typography(source[key]);
      if (spec) appearance[key] = spec;
    }
  }
  const settings = data.settings as Pane["settings"];
  if (settings && (!["public", "unlisted", "private"].includes(settings.visibility) ||
    !bounded(settings.seoTitle, 70) || !bounded(settings.seoDescription, 160) ||
    (settings.username !== undefined && (!bounded(settings.username, 32) || (!draft && !isSlug(settings.username)))))) return null;
  return {
    name: data.name, bio: data.bio, slug: data.slug, links,
    role: data.role as Pane["role"], theme: data.theme as Pane["theme"], layout: data.layout as Pane["layout"],
    ...(data.headerLayout !== undefined && { headerLayout: data.headerLayout as HeaderLayout }),
    avatar: image(data.avatar), cover: image(data.cover), ...(sections && { sections }),
    ...(data.appearance ? { appearance } : {}),
    ...(settings && { settings: { visibility: settings.visibility, seoTitle: settings.seoTitle, seoDescription: settings.seoDescription,
      ...(settings.username !== undefined && { username: settings.username }) } }),
  };
}
