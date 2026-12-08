import { useLayoutEffect, useRef, type RefObject } from "react";

type Box = { left: number; top: number; width: number; height: number };

function layoutBox(node: HTMLElement): Box {
  let left = 0;
  let top = 0;
  for (let parent: HTMLElement | null = node; parent; parent = parent.offsetParent as HTMLElement | null) {
    left += parent.offsetLeft;
    top += parent.offsetTop;
  }
  return { left, top, width: node.offsetWidth, height: node.offsetHeight };
}

export function usePreviewMotion(ref: RefObject<HTMLDivElement | null>) {
  const previous = useRef(new Map<string, Box>());
  const running = useRef(new Map<HTMLElement, Animation>());
  const refresh = useRef<() => void>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const animations = running.current;
    const observer = new ResizeObserver(() => refresh.current?.());
    let observed = new Set<HTMLElement>();
    refresh.current = () => {
      const next = new Map<string, Box>();
      const animate = !motion.matches && document.documentElement.dataset.motion !== "off";
      const targets = new Set<HTMLElement>();
      const changes: { node: HTMLElement; keyframes: Keyframe[] }[] = [];
      for (const node of root.querySelectorAll<HTMLElement>("[data-motion-key]")) {
        const box = layoutBox(node);
        if (!box.width || !box.height) continue;
        if (!observed.has(node)) observer.observe(node);
        targets.add(node);
        const key = node.dataset.motionKey!;
        const old = previous.current.get(key);
        next.set(key, box);
        if (!animate || !previous.current.size) continue;
        if (!old) {
          changes.push({ node, keyframes: [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }] });
          continue;
        }
        if (old.left === box.left && old.top === box.top && old.width === box.width && old.height === box.height) continue;
        const active = animations.get(node);
        const current = active ? new DOMMatrix(getComputedStyle(node).transform) : new DOMMatrix();
        const x = old.left - box.left + current.e;
        const y = old.top - box.top + current.f;
        const sx = old.width * current.a / box.width;
        const sy = old.height * current.d / box.height;
        changes.push({ node, keyframes: [
          { transform: `translate(${x}px, ${y}px) scale(${sx}, ${sy})`, transformOrigin: "top left" },
          { transform: "none", transformOrigin: "top left" },
        ] });
      }
      for (const [node, animation] of animations) if (!animate || !targets.has(node)) {
        animation.cancel();
        animations.delete(node);
      }
      for (const { node, keyframes } of changes) {
        animations.get(node)?.cancel();
        const animation = node.animate(keyframes, { duration: 360, easing: "cubic-bezier(.2,.75,.24,1)" });
        animations.set(node, animation);
        animation.onfinish = () => { if (animations.get(node) === animation) animations.delete(node); };
      }
      for (const node of observed) if (!targets.has(node)) observer.unobserve(node);
      observed = targets;
      previous.current = next;
    };
    motion.addEventListener("change", refresh.current);
    const measure = refresh.current;
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", measure);
      animations.forEach((animation) => animation.cancel());
      animations.clear();
      previous.current.clear();
      refresh.current = null;
    };
  }, [ref]);
  useLayoutEffect(() => { refresh.current?.(); });
}
