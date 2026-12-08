import type { DisplayMode, LinkMetadata } from "./integrations";
import type { CardStyle, Typography } from "./presentation";

export const themes = {
  black: { name: "Black", colors: ["#000000", "#f7f7f7", "#424242"] },
  paper: { name: "Paper", colors: ["#faf0e4", "#30271f", "#fffaf2"] },
  arcade: { name: "Arcade", colors: ["#182b24", "#d7fa91", "#263e32"] },
  slate: { name: "Slate", colors: ["#e9eff8", "#192c47", "#f6f9ff"] },
  bloom: { name: "Bloom", colors: ["#ffe2d9", "#602b35", "#fff3ed"] },
  mono: { name: "Mono", colors: ["#232524", "#faf8f2", "#383b38"] },
  meadow: { name: "Meadow", colors: ["#dceadd", "#204635", "#eff8ec"] },
  cosmic: { name: "Cosmic", colors: ["#101628", "#f3f5ff", "#232e50"] },
} as const;

export const layouts = {
  classic: { name: "Classic", description: "Centered profile" },
  cover: { name: "Cover", description: "Full-width image" },
  grid: { name: "Grid", description: "Two-column links" },
  bento: { name: "Bento", description: "Prominent profile card" },
  editorial: { name: "Editorial", description: "Left-aligned introduction" },
  split: { name: "Split", description: "Photo next to your name" },
  showcase: { name: "Showcase", description: "Cover and large profile title" },
} as const;

export type Theme = keyof typeof themes;
export type Layout = keyof typeof layouts;
export const headerLayouts = {
  classic: "Classic",
  hero: "Hero",
  banner: "Banner",
  cutout: "Cutout",
  shape: "Shape",
} as const;
export type HeaderLayout = keyof typeof headerLayouts;

export const roles = {
  Artist: { icon: "palette", description: "Portfolios, commissions, and shops", layout: "cover", links: ["Portfolio", "Commissions", "Shop"] },
  Gamer: { icon: "game", description: "Streams, videos, and communities", layout: "classic", links: ["Twitch", "YouTube", "Discord"] },
  Developer: { icon: "code", description: "Projects, writing, and code", layout: "grid", links: ["GitHub", "Projects", "Blog"] },
  "Content Creator": { icon: "image", description: "Videos, socials, and collaborations", layout: "classic", links: ["YouTube", "Instagram", "Collaborate"] },
  Other: { icon: "spark", description: "A page for whatever you do", layout: "classic", links: ["Website", "Instagram", "Contact"] },
} as const;

export type Role = keyof typeof roles;
export type PaneLink = { id: string; title: string; url: string };
export const sectionLayouts = ["list", "carousel", "grid", "bento", "row", "masonry", "featured", "slideshow", "accordion"] as const;
export type SectionLayout = typeof sectionLayouts[number];
export type PaneItem = PaneLink & {
  kind: "link" | "social" | "text" | "image" | "video"; body: string; image: string; hidden: boolean;
  style?: CardStyle;
  display?: DisplayMode; metadata?: LinkMetadata; startAt?: number; artwork?: boolean; rounding?: "pill";
};
export const appearanceOptions = {
  font: ["default", "serif", "mono"],
  background: ["solid", "gradient", "grain"],
  buttons: ["rounded", "pill", "square"],
  border: ["none", "line"],
  shadow: ["none", "soft"],
  entrance: ["none", "rise"],
  hover: ["none", "lift"],
  ambient: ["none", "drift"],
  scroll: ["none", "smooth"],
} as const;
export type Appearance = { [K in keyof typeof appearanceOptions]?: typeof appearanceOptions[K][number] } & {
  ground?: string; ink?: string; surface?: string;
  heading?: Typography; body?: Typography;
};
export type PaneSection = {
  id: string;
  title: string;
  layout: SectionLayout;
  spacing: "compact" | "comfortable" | "roomy";
  style: "plain" | "card" | "outline";
  interaction: "none" | "lift";
  hidden: boolean;
  items: PaneItem[];
};
export function newSection(id: string): PaneSection {
  return { id, title: "New section", layout: "list", spacing: "comfortable", style: "plain", interaction: "none", hidden: false, items: [] };
}
export function paneSections(pane: Pane): PaneSection[] {
  return pane.sections ?? [{
    ...newSection("original-links"),
    title: "Links",
    layout: pane.layout === "grid" ? "grid" : "list",
    items: pane.links.map((link) => ({ ...link, kind: "link", body: "", image: "", hidden: false })),
  }];
}
export function visiblePane(pane: Pane): Pane {
  return pane.sections ? { ...pane, sections: pane.sections.filter((section) => !section.hidden)
    .map((section) => ({ ...section, items: section.items.filter((item) => !item.hidden) })) } : pane;
}
export type Pane = {
  name: string;
  slug: string;
  bio: string;
  avatar: string;
  cover: string;
  role: Role;
  theme: Theme;
  layout: Layout;
  headerLayout?: HeaderLayout;
  links: PaneLink[];
  sections?: PaneSection[];
  appearance?: Appearance;
  settings?: { visibility: "public" | "unlisted" | "private"; seoTitle: string; seoDescription: string; username?: string };
};

export function emptyPane(role: Role = "Other"): Pane {
  return { name: "", slug: "", bio: "", avatar: "", cover: "", role, theme: "black", layout: "classic", links: [] };
}

export function slugify(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").slice(0, 32).replace(/^-+|-+$/g, "");
}

export function isSlug(slug: string) {
  return /^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/.test(slug);
}

export function linkUrl(raw: string) {
  const value = raw.trim();
  if (!value) return "";
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

export function linkKind(raw: string) {
  const url = linkUrl(raw);
  if (!url) return "link";
  const host = new URL(url).hostname.replace(/^www\./, "");
  if (host === "twitch.tv") return "twitch";
  if (host === "youtube.com" || host === "youtu.be") return "youtube";
  if (host === "discord.com" || host === "discord.gg") return "discord";
  if (host === "github.com") return "github";
  if (host === "instagram.com") return "instagram";
  if (host === "open.spotify.com") return "spotify";
  if (host === "facebook.com" || host === "fb.watch" || host === "m.facebook.com") return "facebook";
  if (host === "tiktok.com" || host === "vm.tiktok.com" || host === "vt.tiktok.com") return "tiktok";
  if (host === "soundcloud.com" || host === "on.soundcloud.com") return "soundcloud";
  return "link";
}

export function youtubeVideoId(raw: string) {
  const address = linkUrl(raw);
  if (!address) return "";
  const url = new URL(address);
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  const [, section, id] = url.pathname.split("/");
  const video = host === "youtu.be" ? section : host === "youtube.com"
    ? section === "watch" ? url.searchParams.get("v") : ["shorts", "embed", "live"].includes(section) ? id : ""
    : "";
  return video && /^[\w-]{11}$/.test(video) ? video : "";
}

export async function uploadImage(file: File, width = 360, crop?: { zoom: number; x: number; y: number }): Promise<string> {
  if (file.size > 12 * 1024 * 1024) throw new Error("Choose an image under 12 MB.");
  if ((file.type && !file.type.startsWith("image/")) || /svg/i.test(file.type) || /\.svgz?$/i.test(file.name)) throw new Error("Choose a photo such as a JPG or PNG.");
  const url = URL.createObjectURL(file);
  const photo = new Image();
  try {
    photo.src = url;
    await photo.decode().catch(() => { throw new Error("This browser couldn’t open that photo. Try a JPG or PNG."); });
    const ratio = Math.min(1, width / Math.max(photo.naturalWidth, photo.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(photo.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(photo.naturalHeight * ratio));
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("This browser couldn’t process the image.");
    }
    if (crop) {
      const side = Math.min(photo.naturalWidth, photo.naturalHeight) / crop.zoom;
      canvas.width = width;
      canvas.height = width;
      context.drawImage(photo, (photo.naturalWidth - side) * crop.x, (photo.naturalHeight - side) * crop.y, side, side, 0, 0, width, width);
    } else {
      context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    }
    return canvas.toDataURL("image/webp", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}
