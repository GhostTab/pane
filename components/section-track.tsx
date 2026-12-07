"use client";

import { useRef, type ReactNode } from "react";

export function SectionTrack({ label, children, controls }: { label: string; children: ReactNode; controls: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  function move(direction: number) {
    const element = track.current;
    if (!element) return;
    const items = Array.from(element.children) as HTMLElement[];
    const origin = items[0]?.offsetLeft ?? 0;
    const stops = items.map((item) => item.offsetLeft - origin);
    const target = direction > 0
      ? stops.find((stop) => stop > element.scrollLeft + 2)
      : stops.findLast((stop) => stop < element.scrollLeft - 2);
    if (target !== undefined) element.scrollTo({ left: target });
  }
  return <>
    <div ref={track} className="profile-section-items" tabIndex={controls ? 0 : undefined} aria-label={label}>{children}</div>
    {controls && <div className="profile-track-controls">
      <button type="button" onClick={() => move(-1)} aria-label={`Previous item in ${label}`}>←</button>
      <button type="button" onClick={() => move(1)} aria-label={`Next item in ${label}`}>→</button>
    </div>}
  </>;
}
