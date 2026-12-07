import { Mark } from "./ui";

export function RouteLoading({ label = "Loading Pane", variant = "page" }: {
  label?: string;
  variant?: "page" | "profile" | "studio" | "form";
}) {
  return <main id="main" className="route-skeleton" data-variant={variant} aria-busy="true">
    <div className="route-skeleton-status" role="status"><Mark size={21}/><span className="sr-only">{label}</span></div>
    <div className="route-skeleton-grid" aria-hidden="true">
      <div className="route-skeleton-main">
        {variant === "profile" && <span className="route-skeleton-avatar"/>}
        <span className="route-skeleton-title"/><span className="route-skeleton-copy"/>
        <span className="route-skeleton-row"/><span className="route-skeleton-row"/><span className="route-skeleton-row"/>
      </div>
      {(variant === "studio" || variant === "form") && <div className="route-skeleton-preview"><span/></div>}
    </div>
  </main>;
}
