"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

const paneStep = 4200;
const clamp = (n: number) => Math.min(1, Math.max(-1, n));

type Spring = { value: number; speed: number };

function advance(spring: Spring, goal: number, dt: number) {
  spring.speed += ((goal - spring.value) * 135 - spring.speed * 23) * dt;
  spring.value += spring.speed * dt;
  if (Math.abs(goal - spring.value) < .001 && Math.abs(spring.speed) < .005) {
    spring.value = goal;
    spring.speed = 0;
  }
}

export function PublishedPaneCarousel({ panes }: { panes: { slug: string; name: string; preview: ReactNode }[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const count = panes.length;
  const cycle = count * paneStep;

  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    const carousel = root.parentElement;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const cards = Array.from(root.querySelectorAll<HTMLElement>(".published-carousel-pane")).map((node) => ({
      node, x: { value: 0, speed: 0 }, y: { value: 0, speed: 0 }, lift: { value: 0, speed: 0 },
    }));
    const ring: Spring = { value: 0, speed: 0 };
    const pointer = { x: 0, y: 0 };
    let pointerActive = false;
    let frame = 0;
    let last = 0;
    let idle = 0;
    let dragging: { id: number; x: number; lastX: number; time: number; speed: number; moved: boolean; positions: { animation: Animation; time: number }[] } | null = null;
    let snap: { start: number; distance: number; positions: { animation: Animation; time: number }[] } | null = null;
    let suppressClick = false;
    let scrollTime: number | null = null;
    let dragOffset = 0;
    const enabled = () => !motion.matches && document.documentElement.dataset.motion !== "off";

    function animate() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function pause() {
      window.clearTimeout(idle);
      root?.setAttribute("data-paused", "true");
    }
    function resume() {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        if (!dragging && !snap) root?.removeAttribute("data-paused");
      }, 850);
    }
    function orbitAnimations() {
      return cards.flatMap(({ node }) => node.getAnimations().filter((animation) => {
        const name = (animation as CSSAnimation).animationName;
        return name === "pane-gallery-orbit" || name === "pane-gallery-solo";
      }));
    }
    function seekScroll() {
      if (scrollTime === null || dragging || snap) return;
      for (const animation of orbitAnimations()) animation.currentTime = Math.max(0, scrollTime + dragOffset);
    }
    function syncScroll(event: Event) {
      const value = (event as CustomEvent<number | null>).detail;
      if (value === null || !enabled()) {
        scrollTime = null;
        root?.removeAttribute("data-scroll-controlled");
        return;
      }
      root?.setAttribute("data-scroll-controlled", "true");
      scrollTime = count === 1 ? value * 6000 : cycle + value * (count - 1) * paneStep;
      seekScroll();
    }
    function draw(now: number) {
      frame = 0;
      if (!root) return;
      const dt = last ? Math.min((now - last) / 1000, .025) : 1 / 60;
      last = now;
      const bounds = root.getBoundingClientRect();
      const active = pointerActive && enabled() && !dragging && !snap;
      const picked = active ? document.elementFromPoint(pointer.x, pointer.y)?.closest(".published-carousel-pane") : null;
      const measures = cards.map(({ node }) => active ? node.getBoundingClientRect() : null);
      advance(ring, active ? clamp((pointer.x - bounds.left) / Math.max(1, bounds.width) * 2 - 1) : 0, dt);
      let moving = Boolean(ring.value || ring.speed);
      root.style.setProperty("--ring-follow", `${ring.value * 18}px`);
      root.style.setProperty("--ring-yaw", `${ring.value * 3}deg`);

      cards.forEach((card, index) => {
        const rect = measures[index];
        const dx = rect ? (pointer.x - (rect.left + rect.width / 2)) / Math.max(1, rect.width / 2) : 0;
        const dy = rect ? (pointer.y - (rect.top + rect.height / 2)) / Math.max(1, rect.height / 2) : 0;
        const hovered = picked === card.node;
        const proximity = rect ? Math.max(0, 1 - Math.hypot(dx, dy) * .56) : 0;
        const influence = hovered ? 1 : proximity * .23;
        advance(card.x, clamp(dx) * influence, dt);
        advance(card.y, clamp(dy) * influence, dt);
        advance(card.lift, hovered ? 1 : proximity * .26, dt);
        const { value: x } = card.x;
        const { value: y } = card.y;
        const { value: lift } = card.lift;
        card.node.style.setProperty("--pointer-x", x.toFixed(3));
        card.node.style.setProperty("--pointer-y", y.toFixed(3));
        card.node.style.setProperty("--pointer-lift", lift.toFixed(3));
        moving ||= Boolean(x || y || lift || card.x.speed || card.y.speed || card.lift.speed);
      });

      if (snap) {
        const progress = Math.min(1, (now - snap.start) / 420);
        const eased = 1 - (1 - progress) ** 4;
        for (const { animation, time } of snap.positions) animation.currentTime = Math.max(0, time + snap.distance * eased);
        if (progress === 1) {
          if (scrollTime !== null) dragOffset = snap.positions[0].time + snap.distance - scrollTime;
          snap = null;
          seekScroll();
          resume();
        } else moving = true;
      }
      if (moving) animate();
      else last = 0;
    }

    function move(event: PointerEvent) {
      if (!root || !enabled()) return;
      if (dragging?.id === event.pointerId) {
        const dx = event.clientX - dragging.x;
        if (!dragging.moved && Math.abs(dx) < 7) return;
        if (!dragging.moved) {
          dragging.moved = true;
          root.setPointerCapture(event.pointerId);
        }
        const now = performance.now();
        dragging.speed = (event.clientX - dragging.lastX) / Math.max(16, now - dragging.time);
        dragging.lastX = event.clientX;
        dragging.time = now;
        const distance = -dx * paneStep / Math.max(160, root.clientWidth * .45);
        for (const { animation, time } of dragging.positions) animation.currentTime = Math.max(0, time + distance);
        return;
      }
      if (event.pointerType !== "mouse") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointerActive = true;
      pause();
      resume();
      animate();
    }

    function leave() {
      pointerActive = false;
      animate();
      if (!dragging && !snap) resume();
    }

    function down(event: PointerEvent) {
      if (!root || !enabled() || count < 2 || event.button !== 0) return;
      snap = null;
      pointerActive = false;
      suppressClick = false;
      pause();
      const positions = orbitAnimations().map((animation) => ({
        animation, time: typeof animation.currentTime === "number" ? animation.currentTime : 0,
      }));
      if (!positions.length) { resume(); return; }
      // A full turn lets a rightward drag seek backward even at the beginning of the loop.
      const offset = positions[0].time < cycle ? cycle : 0;
      positions.forEach((entry) => { entry.time += offset; entry.animation.currentTime = entry.time; });
      dragging = { id: event.pointerId, x: event.clientX, lastX: event.clientX, time: performance.now(), speed: 0, moved: false, positions };
      animate();
    }

    function finish(event: PointerEvent) {
      if (!dragging || dragging.id !== event.pointerId) return;
      const gesture = dragging;
      dragging = null;
      if (!gesture.moved) { seekScroll(); resume(); return; }
      suppressClick = true;
      const positions = gesture.positions.map(({ animation, time }) => ({ animation, time: Number(animation.currentTime ?? time) }));
      const current = positions[0].time;
      const momentum = event.type === "pointerup" && performance.now() - gesture.time < 90 ? clamp(gesture.speed / 1.8) * paneStep * .55 : 0;
      const destination = Math.round((current - momentum) / paneStep) * paneStep;
      snap = { start: performance.now(), distance: destination - current, positions };
      animate();
    }

    function click(event: MouseEvent) {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }

    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("pointerdown", down);
    root.addEventListener("click", click, true);
    carousel?.addEventListener("pane:gallery-scroll", syncScroll);
    window.dispatchEvent(new Event("pane:gallery-ready"));
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(idle);
      root.removeAttribute("data-paused");
      root.removeAttribute("data-scroll-controlled");
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("click", click, true);
      carousel?.removeEventListener("pane:gallery-scroll", syncScroll);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, [count, cycle]);

  return <div className="published-carousel" data-single={count === 1} role="region" aria-label="Published Panes">
    <div ref={stage} className="published-carousel-stage" style={{ "--pane-cycle": `${cycle}ms` } as CSSProperties}>
      {panes.map(({ slug, name, preview }, position) => (
        <div className="published-carousel-pane" key={slug} style={{ "--pane-delay": `${position ? position * paneStep - cycle : 0}ms` } as CSSProperties}>
          <div className="published-carousel-surface">
            <div className="published-carousel-preview" inert aria-hidden="true">{preview}</div>
            <div className="published-carousel-glint" aria-hidden="true"/>
            <Link className="published-carousel-link" draggable={false} href={`/p/${slug}`} aria-label={`Open ${name}’s published Pane`}/>
          </div>
        </div>
      ))}
    </div>
  </div>;
}
