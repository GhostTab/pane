import Link from "next/link";
import type { ReactNode } from "react";

const glyphs = {
  eye: <><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
  eyeOff: <><path d="m3 3 18 18M10.6 6.1A11 11 0 0 1 22 12a14 14 0 0 1-3.1 3.3M6.2 7.5A15 15 0 0 0 2 12s3.6 6 10 6a10 10 0 0 0 3.2-.5"/><path d="M10.2 10.2a2.5 2.5 0 0 0 3.6 3.6"/></>,
  arrow: <><path d="M4 12h15"/><path d="m13 6 6 6-6 6"/></>,
  upRight: <><path d="M6 18 18 6"/><path d="M8 6h10v10"/></>,
  back: <><path d="M20 12H5"/><path d="m11 6-6 6 6 6"/></>,
  up: <path d="m6 15 6-6 6 6"/>,
  down: <path d="m6 9 6 6 6-6"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  link: <><path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2"/><path d="M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/></>,
  palette: <><path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 1.5 1.5 0 0 1 1.1-2.5H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z"/><path d="M7.5 12h.01M10 7.5h.01M15 7.5h.01M17 11h.01" strokeWidth="2.8"/></>,
  game: <><path d="M7 8h10a4 4 0 0 1 4 3.3l1 5.2a2 2 0 0 1-3.4 1.8L16 16H8l-2.6 2.3A2 2 0 0 1 2 16.5l1-5.2A4 4 0 0 1 7 8Z"/><path d="M8 10v4m-2-2h4m5 0h.01m3 0h.01"/></>,
  code: <path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16"/>,
  spark: <path d="M12 2c.7 6.3 3.7 9.3 10 10-6.3.7-9.3 3.7-10 10C11.3 15.7 8.3 12.7 2 12c6.3-.7 9.3-3.7 10-10Z"/>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.4"/><path d="m3 17 5-4 4 3 4-5 5 6"/></>,
  user: <><circle cx="12" cy="8" r="3.2"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></>,
  phone: <><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></>,
  desktop: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></>,
  share: <><path d="M12 15V3m-4 4 4-4 4 4"/><path d="M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/></>,
  trash: <><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></>,
  lock: <><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
  shop: <><path d="M5 9h14l1 12H4L5 9Zm4 2V6a3 3 0 0 1 6 0v5"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
  globe: <><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
  more: <><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></>,
  edit: <><path d="m14 6 4 4M4 20l4-1 12-12-4-4L4 15z"/></>,
  logout: <><path d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M10 12h11m-4-4 4 4-4 4"/></>,
};

export type Glyph = keyof typeof glyphs;

export function Icon({ name, size = 20 }: { name: Glyph; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{glyphs[name]}</svg>;
}

export function Mark({ size = 23 }: { size?: number }) {
  return <svg className="pane-mark" width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <g className="pane-mark-tiles" fill="currentColor">
      <rect x="8" y="8" width="7" height="7" rx="1.6"/>
      <rect x="17" y="8" width="7" height="7" rx="1.6"/>
      <rect x="8" y="17" width="7" height="7" rx="1.6"/>
      <rect x="17" y="17" width="7" height="7" rx="1.6"/>
    </g>
    <rect className="pane-mark-frame" x="4" y="4" width="24" height="24" stroke="currentColor" strokeWidth="1.2"/>
    <g className="pane-mark-handles" fill="currentColor">
      <rect x="2" y="2" width="4" height="4" rx=".55"/>
      <rect x="26" y="2" width="4" height="4" rx=".55"/>
      <rect x="2" y="26" width="4" height="4" rx=".55"/>
      <rect x="26" y="26" width="4" height="4" rx=".55"/>
    </g>
  </svg>;
}

export function Brand({ className = "" }: { className?: string }) {
  return <Link href="/" className={`brand ${className}`} aria-label="Pane home"><Mark/><span>Pane</span></Link>;
}

export function Action({ href, children, secondary = false, arrow = false }: { href: string; children: ReactNode; secondary?: boolean; arrow?: boolean }) {
  return <Link href={href} className={`btn ${secondary ? "btn--secondary" : "btn--primary"}`}>{children}{arrow && <Icon name="arrow" size={18}/>}</Link>;
}

export function ProfileImage({ source, name, className = "", width = 120 }: { source: string; name: string; className?: string; width?: number }) {
  if (!source) return <span className={`avatar-fallback ${className}`} aria-hidden="true">
    {name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join("").toUpperCase() || <Icon name="user"/>}
  </span>;
  // Uploaded images are already resized and encoded before storage.
  // eslint-disable-next-line @next/next/no-img-element
  return <img draggable={false} className={className} src={source} width={width} height={width} alt="" data-source={source.startsWith("/images/") ? "illustration" : "client"} data-subject="profile portrait"/>;
}
