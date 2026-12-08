export const fontLibrary = {
  Inter: ["Sans-serif", "100..900"], Geist: ["Sans-serif", "100..900"],
  Manrope: ["Sans-serif", "200..800"], "DM Sans": ["Sans-serif", "100..1000"],
  "Space Grotesk": ["Futuristic", "300..700"], Sora: ["Futuristic", "100..800"],
  Outfit: ["Sans-serif", "100..900"], Poppins: ["Sans-serif", "300;400;500;600;700;800;900"],
  "Playfair Display": ["Serif", "400..900"], "Instrument Serif": ["Editorial", "400"],
  "Cormorant Garamond": ["Editorial", "300..700"], "Bodoni Moda": ["Editorial", "400..900"],
  Syne: ["Display", "400..800"], Unbounded: ["Futuristic", "200..900"],
  "Bebas Neue": ["Display", "400"], "JetBrains Mono": ["Monospace", "100..800"],
  Caveat: ["Handwriting", "400..700"], "Permanent Marker": ["Handwriting", "400"],
  "Space Mono": ["Retro", "400;700"], "Press Start 2P": ["Retro", "400"],
  "Plus Jakarta Sans": ["Sans-serif", "200..800"], "Work Sans": ["Sans-serif", "100..900"],
  "Source Sans 3": ["Sans-serif", "200..900"], "IBM Plex Sans": ["Sans-serif", "100..700"],
  "Public Sans": ["Sans-serif", "100..900"], Rubik: ["Sans-serif", "300..900"],
  Lora: ["Serif", "400..700"], Literata: ["Serif", "200..900"],
  Newsreader: ["Editorial", "200..800"], Fraunces: ["Editorial", "100..900"],
  "Libre Baskerville": ["Serif", "400;700"], "DM Serif Display": ["Serif", "400"],
  Anton: ["Display", "400"], "Archivo Black": ["Display", "400"],
  "Barlow Condensed": ["Display", "300;400;500;600;700;800;900"],
  "IBM Plex Mono": ["Monospace", "300;400;500;600;700"], "Roboto Mono": ["Monospace", "100..700"],
  "Dancing Script": ["Handwriting", "400..700"], "Patrick Hand": ["Handwriting", "400"],
  VT323: ["Retro", "400"], Orbitron: ["Futuristic", "400..900"], Rajdhani: ["Futuristic", "300;400;500;600;700"],
} as const;

export type FontName = keyof typeof fontLibrary;
export type Typography = { family?: FontName; weight?: number; size?: number; tracking?: number; leading?: number; color?: string };
export const cardSurfaces = ["solid", "transparent", "glass", "frosted", "gradient", "outlined", "borderless", "shadow", "image", "custom"] as const;
export const mediaModes = ["full bleed", "contained", "framed", "overlay", "minimal"] as const;
export const ratios = ["auto", "1:1", "4:3", "16:9", "9:16", "3:2"] as const;
export const cardChoices = {
  surface: cardSurfaces, presentation: mediaModes, ratio: ratios,
  fit: ["cover", "contain"], align: ["left", "center", "right"], placement: ["top", "center", "bottom"],
  size: ["compact", "regular", "wide"], iconStyle: ["tile", "round", "plain"], iconPosition: ["leading", "trailing", "above"],
} as const;
export const cardNumbers = {
  radius: [0, 100], padding: [0, 48], opacity: [20, 100], tintOpacity: [0, 100], blur: [0, 32],
  borderOpacity: [0, 100], shadow: [0, 100], focalX: [0, 100], focalY: [0, 100],
  overlay: [0, 100], iconSize: [16, 48],
} as const;
export type CardStyle = { [K in keyof typeof cardChoices]?: typeof cardChoices[K][number] } &
  { [K in keyof typeof cardNumbers]?: number } & {
    color?: string; tint?: string; endColor?: string; backgroundImage?: string; thumbnail?: string; icon?: string;
    hideLabel?: boolean; showDescription?: boolean; autoplay?: boolean; loop?: boolean; controls?: boolean;
    text?: Typography;
  };

export function fontStack(family: FontName) {
  const category = fontLibrary[family][0];
  const fallback = category === "Serif" || category === "Editorial" ? "Georgia, serif" : category === "Monospace" ? "monospace" : "system-ui, sans-serif";
  return `"${family}", ${fallback}`;
}

export function fontStylesheet(families: FontName[]) {
  const params = new URLSearchParams({ display: "swap" });
  for (const family of [...new Set(families)].sort()) params.append("family", `${family}:wght@${fontLibrary[family][1]}`.replace(/:wght@400$/, ""));
  return `https://fonts.googleapis.com/css2?${params}`;
}
