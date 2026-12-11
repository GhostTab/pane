"use client";

import { useEffect, useRef, useState } from "react";
import type { Pane } from "@/lib/pane";
import { Profile } from "./profile";
import { usePreviewMotion } from "./use-preview-motion";

const designs = [
  { name: "Index", detail: "A quiet list with a centered introduction.", layout: "classic", headerLayout: "classic", theme: "black", section: "list" },
  { name: "Field Journal", detail: "A full-width photograph with a serif title and a leading story.", layout: "editorial", headerLayout: "hero", theme: "paper", section: "featured" },
  { name: "Contact Sheet", detail: "An offset portrait and a modular grid of links.", layout: "bento", headerLayout: "banner", theme: "cosmic", section: "bento" },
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
    appearance: index === 1 ? pane.appearance : undefined,
    sections: pane.sections?.map((section) => ({ ...section, layout: design.section })),
  };
  return <div className="expression-study" ref={study}>
    <div className="expression-controls">
      <div role="group" aria-label="Profile composition">
        {designs.map(({ name }, position) => <button type="button" key={name} aria-pressed={position === index}
          onClick={() => { manual.current = true; setIndex(position); }}>{name}</button>)}
      </div>
      <p>{design.detail}</p>
    </div>
    <div className="expression-preview" ref={preview} inert><Profile pane={specimen}/></div>
  </div>;
}

export function StudioStudy() {
  return <div className="landing-studio-demo">
    <iframe title="Interactive Pane Studio demo" src="/studio/demo?blank=1" loading="lazy"/>
  </div>;
}
