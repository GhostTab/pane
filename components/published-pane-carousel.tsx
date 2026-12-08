"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./ui";

export function PublishedPaneCarousel({ panes }: { panes: { slug: string; name: string; preview: ReactNode }[] }) {
  const [index, setIndex] = useState(0);
  const [entered, setEntered] = useState(false);
  const region = useRef<HTMLDivElement>(null);
  const count = panes.length;
  const current = index % count;

  useEffect(() => {
    const target = region.current;
    if (!target) return;
    if (!("IntersectionObserver" in window)) {
      const frame = requestAnimationFrame(() => setEntered(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setEntered(true);
        observer.disconnect();
      }
    }, { threshold: .15 });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  function move(direction: number) {
    setIndex((active) => (active + direction + count) % count);
  }

  return <div ref={region} className="published-carousel" data-entered={entered} role="region"
    aria-label="Published Panes" aria-roledescription={count > 1 ? "carousel" : undefined}
    onKeyDown={(event) => {
      if (count < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1);
    }}>
    <div className="published-carousel-stage">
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
      <span role="status" className="published-carousel-count"><span className="sr-only">{panes[current].name}, Pane </span>{current + 1} / {count}</span>
      <button type="button" className="icon-button" onClick={() => move(1)} aria-label="Next Pane"><Icon name="arrow" size={17}/></button>
    </div>}
  </div>;
}
