"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./ui";

export function PublishedPaneCarousel({ panes }: { panes: { slug: string; name: string; preview: ReactNode }[] }) {
  const [index, setIndex] = useState(0);
  const [entered, setEntered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const region = useRef<HTMLDivElement>(null);
  const count = panes.length;
  const current = index % count;

  useEffect(() => {
    const target = region.current;
    if (!target) return;
    if (!("IntersectionObserver" in window)) {
      const frame = requestAnimationFrame(() => { setEntered(true); setVisible(true); });
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      const onScreen = entry.isIntersecting && entry.intersectionRatio >= .15;
      setVisible(onScreen);
      if (onScreen) setEntered(true);
    }, { threshold: .15 });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (count < 2 || !visible || paused || interacting) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      if (document.hidden || motion.matches || document.documentElement.dataset.motion === "off" || region.current?.contains(document.activeElement) && document.activeElement?.matches(".published-carousel-link")) return;
      setIndex((active) => (active + 1) % count);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [count, visible, paused, interacting]);

  function move(direction: number) {
    setIndex((active) => (active + direction + count) % count);
  }

  return <div ref={region} className="published-carousel" data-entered={entered} role="region"
    aria-label="Published Panes" aria-roledescription={count > 1 ? "carousel" : undefined}
    onKeyDown={(event) => {
      if (count < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
      event.preventDefault();
      if ((event.target as HTMLElement).matches(".published-carousel-link")) region.current?.querySelector<HTMLButtonElement>(".published-carousel-controls button")?.focus();
      move(event.key === "ArrowRight" ? 1 : -1);
    }}>
    <div className="published-carousel-stage" onPointerEnter={(event) => { if (event.pointerType === "mouse") setInteracting(true); }} onPointerLeave={() => setInteracting(false)}>
      {panes.map(({ slug, name, preview }, position) => {
        const offset = count > 2 ? (position - current + count + 1) % count - 1 : position - current;
        return <div className="published-carousel-pane" data-offset={offset} key={slug} aria-hidden={offset !== 0 || undefined}>
          <div className="published-carousel-preview" inert aria-hidden="true">{preview}</div>
          {offset === 0 && <Link className="published-carousel-link" href={`/p/${slug}`} aria-label={`Open ${name}’s published Pane`}/>}
        </div>;
      })}
    </div>
    {count > 1 && <div className="published-carousel-controls">
      <button type="button" className="icon-button" onClick={() => move(-1)} aria-label="Previous Pane"><Icon name="back" size={17}/></button>
      <span aria-live={paused ? "polite" : "off"} className="published-carousel-count"><span className="sr-only">{panes[current].name}, Pane </span>{current + 1} / {count}</span>
      <button type="button" className="icon-button" onClick={() => move(1)} aria-label="Next Pane"><Icon name="arrow" size={17}/></button>
      <button type="button" className="published-carousel-pause" onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>
    </div>}
  </div>;
}
