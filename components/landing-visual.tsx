"use client";

import { useEffect } from "react";

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const progress = (value: number, start: number, end: number) => clamp((value - start) / (end - start));

export function LandingMotion() {
  useEffect(() => {
    const page = document.querySelector<HTMLElement>("[data-landing-motion]");
    if (!page) return;
    const hero = page.querySelector<HTMLElement>(".hero-editorial");
    const heroSequence = page.querySelector<HTMLElement>(".hero-sequence");
    const gallery = page.querySelector<HTMLElement>(".gallery-sequence");
    const workflow = page.querySelector<HTMLElement>(".workflow-section");
    const expressions = page.querySelector<HTMLElement>("#expressions");
    const canvas = page.querySelector<HTMLElement>("#canvas");
    const footer = document.querySelector<HTMLElement>(".site-footer");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let displayedScroll = window.scrollY;
    let lastFrame = 0;

    function update(now: number) {
      frame = 0;
      if (!page) return;
      const enabled = !motion.matches && document.documentElement.dataset.motion !== "off";
      page.toggleAttribute("data-scroll-motion", enabled);
      footer?.toggleAttribute("data-scroll-motion", enabled);
      const track = gallery?.querySelector<HTMLElement>(".published-carousel");
      if (!enabled) {
        displayedScroll = window.scrollY;
        lastFrame = 0;
        track?.dispatchEvent(new CustomEvent("pane:gallery-scroll", { detail: null }));
        return;
      }
      const targetScroll = window.scrollY;
      const dt = lastFrame ? Math.min(now - lastFrame, 35) : 16.67;
      lastFrame = now;
      // Only the visual layers ease toward scroll. Native page position stays untouched.
      displayedScroll = Math.max(targetScroll - 115, Math.min(targetScroll + 115, displayedScroll));
      displayedScroll += (targetScroll - displayedScroll) * (1 - Math.exp(-dt / 78));
      if (Math.abs(displayedScroll - targetScroll) < .4) displayedScroll = targetScroll;
      const lag = targetScroll - displayedScroll;
      const viewport = window.innerHeight;
      const heroBox = heroSequence?.getBoundingClientRect();
      const headingBox = gallery?.parentElement?.getBoundingClientRect();
      const galleryBox = gallery?.getBoundingClientRect();
      const workflowBox = workflow?.getBoundingClientRect();
      const footerBox = footer?.getBoundingClientRect();
      const pinned = gallery?.querySelector<HTMLElement>(".gallery-pin");
      const pinTop = pinned ? Number.parseFloat(getComputedStyle(pinned).top) || 0 : 0;
      const pinDistance = pinned && galleryBox ? galleryBox.height - pinned.offsetHeight : 0;
      const rotation = galleryBox
        ? pinDistance > 24
          ? progress(-galleryBox.top + pinTop - lag, 0, pinDistance)
          : progress(-galleryBox.top - lag, -viewport * .7, Math.max(0, galleryBox.height - viewport * .25))
        : 0;
      const assembly = galleryBox ? progress(-galleryBox.top - lag, -viewport * .88, -Math.max(0, pinTop)) : 1;
      const exit = galleryBox ? progress(galleryBox.bottom + lag, viewport * .78, viewport * .14) : 0;

      const heroTravel = heroBox ? progress(-heroBox.top - lag, 0, heroBox.height * .58) : 0;
      hero?.style.setProperty("--hero-travel", String(heroTravel));
      hero?.style.setProperty("--hero-release", String(progress(heroTravel, .25, 1)));
      if (expressions) {
        const bounds = expressions.getBoundingClientRect();
        const value = progress(-bounds.top - lag, -viewport * .52, Math.max(viewport * .08, bounds.height - viewport * .75));
        expressions.dispatchEvent(new CustomEvent("pane:expression-progress", { detail: value }));
      }
      if (canvas) canvas.style.setProperty("--canvas-progress", String(progress(-canvas.getBoundingClientRect().top - lag, -viewport * .86, -viewport * .1)));
      gallery?.parentElement?.style.setProperty("--gallery-lead", String(headingBox ? progress(-headingBox.top - lag, -viewport * .92, -viewport * .3) : 1));
      gallery?.style.setProperty("--gallery-assembly", String(assembly));
      gallery?.style.setProperty("--gallery-exit", String(exit));
      track?.dispatchEvent(new CustomEvent("pane:gallery-scroll", { detail: rotation }));
      workflow?.style.setProperty("--workflow-progress", String(workflowBox ? progress(-workflowBox.top - lag, -viewport * .9, viewport * .16) : 1));
      footer?.style.setProperty("--footer-progress", String(footerBox ? progress(-footerBox.top - lag, -viewport * .92, -viewport * .26) : 1));
      if (lag) schedule();
      else lastFrame = 0;
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function moveHero(event: PointerEvent) {
      if (!hero || event.pointerType !== "mouse" || motion.matches || document.documentElement.dataset.motion === "off") return;
      const heroPanes = hero.querySelector<HTMLElement>(".landing-hero-panes");
      const bounds = hero.getBoundingClientRect();
      heroPanes?.style.setProperty("--hero-pointer-x", String((event.clientX - bounds.left) / bounds.width - .5));
      heroPanes?.style.setProperty("--hero-pointer-y", String((event.clientY - bounds.top) / bounds.height - .5));
    }
    function resetHero() {
      const heroPanes = hero?.querySelector<HTMLElement>(".landing-hero-panes");
      heroPanes?.style.removeProperty("--hero-pointer-x");
      heroPanes?.style.removeProperty("--hero-pointer-y");
    }

    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(page);
    if (gallery) observer?.observe(gallery);
    const preferences = new MutationObserver(schedule);
    preferences.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("pane:gallery-ready", schedule);
    page.addEventListener("focusin", schedule);
    page.addEventListener("focusout", schedule);
    motion.addEventListener("change", schedule);
    hero?.addEventListener("pointermove", moveHero);
    hero?.addEventListener("pointerleave", resetHero);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      preferences.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pane:gallery-ready", schedule);
      page.removeEventListener("focusin", schedule);
      page.removeEventListener("focusout", schedule);
      motion.removeEventListener("change", schedule);
      hero?.removeEventListener("pointermove", moveHero);
      hero?.removeEventListener("pointerleave", resetHero);
      page.removeAttribute("data-scroll-motion");
      footer?.removeAttribute("data-scroll-motion");
    };
  }, []);

  return null;
}
