"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const name = "PANE";
const glyphs = "0183479KXZ*";

export function PaneIntro() {
  const pathname = usePathname();
  const [show, setShow] = useState(pathname === "/");
  const [ready, setReady] = useState(false);
  const word = useRef<HTMLSpanElement>(null);
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const title = word.current;
    const intro = overlay.current;
    if (pathname !== "/" || !show || !title || !intro) return;

    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const motionOff = () => preference.matches || document.documentElement.dataset.motion === "off";
    let frame = 0;
    let start = 0;
    let previousTick = -1;
    function animate(time: number) {
      if (!title || !intro) return;
      if (motionOff()) {
        title.textContent = name;
        setReady(true);
        return;
      }
      if (!start) {
        start = time;
        setReady(true);
      }
      const elapsed = time - start;
      if (elapsed >= 2000) {
        title.textContent = name;
        intro.setAttribute("data-revealing", "");
        return;
      }
      const tick = Math.floor(elapsed / 95);
      if (tick !== previousTick) {
        previousTick = tick;
        const letters = Math.max(0, Math.min(name.length, Math.floor((elapsed - 1100) / 150)));
        title.textContent = [...name].map((letter, index) => index < letters ? letter : glyphs[(tick * 3 + index * 5) % glyphs.length]).join("");
      }
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [pathname, show]);

  if (!show || pathname !== "/") return null;
  return <div className="pane-intro" ref={overlay} data-ready={ready} role="status" onAnimationEnd={(event) => {
    if (event.target === event.currentTarget && event.animationName === "pane-intro-out") setShow(false);
  }}>
    <span className="pane-intro-word" ref={word} aria-hidden="true">{name}</span>
    <span className="sr-only">Loading Pane</span>
  </div>;
}
