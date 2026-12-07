import { Mark } from "./ui";

export function RouteLoading({ label = "Loading Pane" }: { label?: string }) {
  return <main id="main" className="route-loading">
    <div className="route-loading-center" role="status">
      <div className="route-loading-mark" aria-hidden="true"><Mark size={33}/></div>
      <span className="route-loading-wordmark" aria-hidden="true">Pane</span>
      <span className="route-loading-label">{label}…</span>
    </div>
  </main>;
}
