"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Brand } from "./ui";

const sections = [
  { id: "examples", label: "For you" },
  { id: "how-it-works", label: "How it works" },
  { id: "discover", label: "Community" },
];

export function HomeHeader({ studioLink, actions }: { studioLink: ReactNode; actions: ReactNode }) {
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");

  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const hero = document.querySelector(".home-hero");
    const footer = document.querySelector(".home-footer");
    const dock = document.querySelector(".home-scroll-dock");
    let frame = 0;
    let compact = false;
    const headings = sections.map(({ id }) => document.getElementById(id));
    function update() {
      frame = 0;
      const next = window.scrollY > (compact ? 12 : 32);
      if (next !== compact) element?.toggleAttribute("data-compact", next);
      compact = next;
      const heroBounds = hero?.getBoundingClientRect();
      const footerBounds = footer?.getBoundingClientRect();
      const pastIntro = Boolean(heroBounds && heroBounds.top < -innerHeight * .62);
      const atFooter = Boolean(footerBounds && footerBounds.top < innerHeight * .72);
      element?.toggleAttribute("data-docked", pastIntro && !atFooter);
      dock?.toggleAttribute("data-visible", pastIntro && !atFooter);
      const current = headings.findLast((section) => section && section.getBoundingClientRect().top <= 120);
      setActive(current?.id ?? "");
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const mobile = window.matchMedia("(max-width: 720px)");
    const resize = () => { if (!mobile.matches) setOpen(false); };
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    mobile.addEventListener("change", resize);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      mobile.removeEventListener("change", resize);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return <header className="site-header nav nav--centre" ref={header} data-menu-open={open}>
    <a className="skip-link" href="#main">Skip to content</a>
    <div className="wrap site-header-inner">
      <Brand className="nav__logo"/>
      <button type="button" ref={trigger} className="site-menu-toggle" aria-expanded={open} aria-controls="home-navigation"
        aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => setOpen((value) => !value)}>
        <span className="site-menu-label" aria-hidden="true">{open ? "Close" : "Menu"}</span>
        <span className="site-menu-icon" aria-hidden="true"><i/><i/></span>
      </button>
      <nav id="home-navigation" aria-label="Main navigation" className="site-nav nav-centre" onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) {
          if (open) trigger.current?.focus();
          setOpen(false);
        }
      }}>
        {sections.map(({ id, label }) => <Link key={id} href={"#" + id} className="m-link m-link--bare"
          aria-current={active === id ? "location" : undefined}>{label}</Link>)}
        {studioLink}
      </nav>
      <div className="site-actions nav__actions">{actions}</div>
    </div>
  </header>;
}
