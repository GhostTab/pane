"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { examples } from "@/lib/examples";
import { themes, type Theme } from "@/lib/pane";
import { BrowserBar, Profile } from "./profile";
import { Icon } from "./ui";

export function LandingMotion() {
  useEffect(() => {
    document.dispatchEvent(new Event("pane:landing"));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-revealed", "");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.18, rootMargin: "0px 0px -5% 0px" });
    document.querySelectorAll("[data-reveal]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  return <Script type="module" src="/assets/pane-motion.mjs" strategy="afterInteractive"/>;
}

export function LandingVisual() {
  const [theme, setTheme] = useState<Theme>("cosmic");
  return <div className="landing-stage hero__art ly-collage" data-enter-media="" data-visual="app" data-moment="cursor-spotlight">
    <div className="stage-effect" data-fx="gradient-mesh" data-fx-params='{"speed":0.05,"relief":0.24}' aria-hidden="true"/>
    <div className="stage-orbit" aria-hidden="true"><i/><i/><i/><i/></div>
    <div className="app-frame hero-browser" data-ui="profile">
      <BrowserBar slug="mika"/>
      <div className="profile-preview-motion" key={theme}><Profile pane={{ ...examples[0], theme }} compact/></div>
    </div>
    <div className="hero-theme">
      <span><Icon name="palette" size={15}/>Page theme</span>
      <div className="hero-swatches" aria-label="Change example theme">
        {(["cosmic", "paper", "arcade", "slate"] as const).map((key) => <button type="button" key={key} aria-label={themes[key].name} aria-pressed={theme === key} onClick={() => setTheme(key)}>
          <i style={{ background: themes[key].colors[0] }}>{key === theme && <Icon name="check" size={14}/>}</i>
        </button>)}
      </div>
    </div>
    <button type="button" className="stage-motion-toggle" aria-label="Pause background animation" aria-pressed="false" hidden data-motion-toggle="">
      <span aria-hidden="true">Ⅱ</span>
    </button>
  </div>;
}
