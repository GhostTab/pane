import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

export function PublishedPaneCarousel({ panes }: { panes: { slug: string; name: string; preview: ReactNode }[] }) {
  const cycle = panes.length * 4.2;

  return <div className="published-carousel" data-single={panes.length === 1} role="region" aria-label="Published Panes">
    <div className="published-carousel-stage" style={{ "--pane-cycle": `${cycle}s` } as CSSProperties}>
      {panes.map(({ slug, name, preview }, position) => (
        <div className="published-carousel-pane" key={slug} style={{ "--pane-delay": `${position ? position * 4.2 - cycle : 0}s` } as CSSProperties}>
          <div className="published-carousel-preview" inert aria-hidden="true">{preview}</div>
          <Link className="published-carousel-link" href={`/p/${slug}`} aria-label={`Open ${name}’s published Pane`}/>
        </div>
      ))}
    </div>
  </div>;
}
