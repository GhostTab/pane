import { Action, Brand } from "@/components/ui";

export default function NotFound() {
  return <div className="empty-page">
    <header className="flow-header wrap"><Brand/></header>
    <main id="main" data-enter=""><h1>Page unavailable</h1><p>Check the address or ask the owner for their published link.</p><Action href="/" arrow>Go to Pane</Action></main>
  </div>;
}
