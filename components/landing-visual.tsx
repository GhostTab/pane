"use client";

import Script from "next/script";
import { useEffect } from "react";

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
