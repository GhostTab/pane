"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function PaneMetrics({ slug, children }: { slug: string; children: ReactNode }) {
  const recorded = useRef("");
  useEffect(() => {
    if (recorded.current === slug) return;
    recorded.current = slug;
    let event: "session" | "view" = "view";
    try {
      const key = `pane-view:${slug}:${new Date().toISOString().slice(0, 10)}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        event = "session";
      }
    } catch { /* Storage restrictions only affect session counts. */ }
    send(slug, event);
  }, [slug]);
  return <div onClick={(event) => {
    if (event.target instanceof Element && event.target.closest('a[rel~="nofollow"]')) send(slug, "click");
  }}>{children}</div>;
}

function send(slug: string, event: "view" | "session" | "click") {
  void fetch("/api/pane/metrics", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, event }), keepalive: true }).catch(() => {});
}
