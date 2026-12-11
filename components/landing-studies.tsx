"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { paneSections, type Pane } from "@/lib/pane";
import { Profile } from "./profile";
import { usePreviewMotion } from "./use-preview-motion";

const designs = [
  { name: "Index", detail: "Centered portrait, a short bio, and a clean list of links.", layout: "classic", headerLayout: "classic", theme: "black", section: "list" },
  { name: "Field Journal", detail: "A full-bleed portrait with a serif headline and a featured lead.", layout: "editorial", headerLayout: "hero", theme: "paper", section: "featured" },
  { name: "Contact Sheet", detail: "A wide banner, offset portrait, and modular grid.", layout: "bento", headerLayout: "banner", theme: "cosmic", section: "bento" },
] as const;

export function ExpressionStudy({ pane }: { pane: Pane }) {
  const [index, setIndex] = useState(0);
  const manual = useRef(false);
  const study = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  usePreviewMotion(preview);

  useEffect(() => {
    const section = study.current?.closest("#expressions");
    if (!section) return;
    const update = (event: Event) => {
      if (!manual.current && event instanceof CustomEvent) setIndex(Math.min(designs.length - 1, Math.floor(event.detail * designs.length)));
    };
    section.addEventListener("pane:expression-progress", update);
    return () => section.removeEventListener("pane:expression-progress", update);
  }, []);

  const design = designs[index];
  const specimen: Pane = {
    ...pane, theme: design.theme, layout: design.layout, headerLayout: design.headerLayout,
    avatar: pane.avatar || pane.cover,
    cover: pane.cover || pane.avatar,
    appearance: index === 1 ? { heading: { family: "Instrument Serif" } } : undefined,
    sections: paneSections(pane).map((section) => ({ ...section, layout: design.section })),
  };
  return <div className="expression-study" ref={study}>
    <div className="expression-controls">
      <div role="group" aria-label="Profile composition">
        {designs.map(({ name, layout }, position) => <button type="button" key={name} aria-pressed={position === index}
          onClick={() => { manual.current = true; setIndex(position); }}>
          <span className="expression-diagram" data-layout={layout} aria-hidden="true"><i/><b/><b/></span>{name}
        </button>)}
      </div>
      <p>{design.detail}</p>
      <Link className="m-link" href={`/p/${pane.slug}`}>View {pane.name}’s published Pane</Link>
    </div>
    <div className="expression-preview" ref={preview} inert><Profile pane={specimen}/></div>
  </div>;
}

export function StudioStudy() {
  return <div className="landing-studio-demo">
    <iframe title="Interactive Pane Studio demo" src="/studio/demo?blank=1" loading="lazy"/>
  </div>;
}
