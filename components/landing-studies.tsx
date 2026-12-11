"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { paneSections, type Pane } from "@/lib/pane";
import { Icon } from "./ui";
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
    </div>
    <div className="expression-preview" ref={preview} inert><Profile pane={specimen}/></div>
  </div>;
}

export function AudienceStudy({ panes }: { panes: Pane[] }) {
  const [selected, setSelected] = useState(0);
  const preview = useRef<HTMLDivElement>(null);
  usePreviewMotion(preview);
  const categories = [...new Map(panes.map((pane) => [pane.role, pane])).values()];
  const pane = categories[selected] ?? categories[0];
  const source = pane.cover || pane.avatar;
  return <div className="home-audience-study">
    <div className="home-audience-options" role="group" aria-label="Choose a role">
      {categories.map(({ role, avatar, cover }, index) => (
        <button key={role} type="button" aria-pressed={index === selected} onClick={() => setSelected(index)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {(cover || avatar) && <img src={cover || avatar} alt="" width="180" height="108" loading="lazy"/>}
          <span>{role}</span>
        </button>
      ))}
    </div>
    <div className="home-audience-stage">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {source && <img key={source} src={source} width="840" height="620" alt="" loading="lazy"/>}
      <div className="home-audience-name"><strong>{pane.name}</strong><span>{pane.role}</span>
        <Link className="btn btn--secondary" href={`/p/${pane.slug}`}>View published Pane <Icon name="upRight" size={16}/></Link>
      </div>
      <div className="home-profile-window" ref={preview} inert><Profile pane={pane} compact/></div>
    </div>
  </div>;
}

export function StudioStudy() {
  return <div className="landing-studio-demo">
    <iframe title="Interactive Pane Studio demo" src="/studio/demo?blank=1" loading="lazy"/>
  </div>;
}
