export function RouteLoading({ label = "Loading Pane" }: { label?: string }) {
  return <main id="main" className="route-loading">
    <div role="status" className="route-loading-indicator">
      <span className="route-spinner" aria-hidden="true"/>
      <span className="sr-only">{label}</span>
    </div>
  </main>;
}
