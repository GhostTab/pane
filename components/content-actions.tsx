"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon, type Glyph } from "./ui";

export type RowAction = { label: string; icon: Glyph; run: () => void; disabled?: boolean };

export function ContentActions({ title, actions, onEdit, preview = false }: { title: string; actions: RowAction[]; onEdit?: () => void; preview?: boolean }) {
  const [menu, setMenu] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = popup.current;
    const button = trigger.current;
    if (!preview || !menu || !panel || !button || !panel.showPopover) return;
    panel.showPopover();
    const position = () => {
      const anchor = button.getBoundingClientRect();
      const width = panel.offsetWidth;
      const height = panel.offsetHeight;
      panel.style.left = Math.max(8, Math.min(window.innerWidth - width - 8, anchor.right - width)) + "px";
      panel.style.top = Math.max(8, anchor.bottom + height + 12 > window.innerHeight ? anchor.top - height - 4 : anchor.bottom + 4) + "px";
    };
    position();
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    return () => {
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
      if (panel.matches(":popover-open")) panel.hidePopover();
    };
  }, [menu, preview]);
  useEffect(() => {
    if (!menu) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setMenu(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [menu]);
  return <div className="content-row-menu" ref={root} onBlur={(event) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(false);
  }} onKeyDown={(event) => {
    if (event.key === "Escape" && menu) { setMenu(false); trigger.current?.focus(); }
  }}>
    <button type="button" className="content-row-more" ref={trigger} aria-label={`Actions for ${title}`} aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name="more" size={17}/></button>
    {menu && <div className="content-row-actions" ref={popup} popover={preview ? "manual" : undefined}>
      {onEdit && <button type="button" onClick={() => { setMenu(false); trigger.current?.focus(); onEdit(); }}><Icon name="edit" size={15}/>Edit</button>}
      {actions.map(({ label, icon, run, disabled }) => <button key={label} type="button" disabled={disabled} data-danger={icon === "trash"} onClick={() => {
        setMenu(false);
        trigger.current?.focus();
        run();
      }}><Icon name={icon} size={15}/>{label}</button>)}
    </div>}
  </div>;
}
