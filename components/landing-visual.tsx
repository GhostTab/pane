"use client";

import { useEffect } from "react";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function LandingMotion() {
  useEffect(() => {
    const page = document.querySelector<HTMLElement>("[data-landing-motion]");
    if (!page) return;
    const hero = page.querySelector<HTMLElement>(".home-hero");
    const expressions = document.getElementById("expressions");
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const enabled = () => !preference.matches && document.documentElement.dataset.motion !== "off";
    let frame = 0;
    let expressionIndex = -1;

    function update() {
      frame = 0;
      if (!enabled()) {
        page?.removeAttribute("data-scroll-motion");
        return;
      }
      page?.setAttribute("data-scroll-motion", "");
      const viewport = innerHeight;
      const rail = page?.querySelector<HTMLOListElement>(".home-process ol");
      const features = page?.querySelector<HTMLElement>(".home-feature-stack");
      hero?.style.setProperty("--hero-progress", String(clamp(scrollY / (viewport * .85))));
      if (rail) {
        const bounds = rail.getBoundingClientRect();
        rail.style.setProperty("--rail-progress", String(clamp((viewport * .48 - bounds.top) / bounds.height)));
      }
      for (const scene of page?.querySelectorAll<HTMLElement>("[data-home-scene]") ?? []) {
        const bounds = scene.getBoundingClientRect();
        const progress = clamp((viewport * .9 - bounds.top) / (viewport * .65));
        scene.style.setProperty("--scene-progress", String(progress));
      }
      if (features) {
        const bounds = features.getBoundingClientRect();
        features.style.setProperty("--stack-progress", String(clamp((viewport * .87 - bounds.top) / (viewport * .62))));
      }
      if (expressions) {
        const bounds = expressions.getBoundingClientRect();
        const progress = clamp((viewport * .62 - bounds.top) / Math.max(viewport * .75, bounds.height));
        const index = Math.min(2, Math.floor(progress * 3));
        if (index !== expressionIndex) {
          expressionIndex = index;
          expressions.dispatchEvent(new CustomEvent("pane:expression-progress", { detail: progress }));
        }
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function pointer(event: PointerEvent) {
      if (!hero || event.pointerType !== "mouse" || !enabled()) return;
      hero.style.setProperty("--pointer-offset", `${(event.clientX / innerWidth - .5) * 22}px`);
    }
    function leave() { hero?.style.removeProperty("--pointer-offset"); }

    const observer = new ResizeObserver(schedule);
    observer.observe(page);
    const preferences = new MutationObserver(schedule);
    preferences.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    preference.addEventListener("change", schedule);
    hero?.addEventListener("pointermove", pointer);
    hero?.addEventListener("pointerleave", leave);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      preferences.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      preference.removeEventListener("change", schedule);
      hero?.removeEventListener("pointermove", pointer);
      hero?.removeEventListener("pointerleave", leave);
      page.removeAttribute("data-scroll-motion");
    };
  }, []);
  return null;
}
