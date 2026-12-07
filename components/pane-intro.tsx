"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Mark } from "./ui";

export function PaneIntro() {
  const pathname = usePathname();
  const [show, setShow] = useState(pathname === "/");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!show || pathname !== "/") return null;
  return <div className="pane-intro" data-ready={ready} onAnimationEnd={(event) => {
    if (event.target === event.currentTarget && event.animationName === "pane-intro-out") setShow(false);
  }}>
    <div className="pane-intro-lockup" role="status">
      <Mark size={72}/>
      <span aria-hidden="true">Pane</span>
      <span className="sr-only">Loading Pane</span>
    </div>
  </div>;
}
