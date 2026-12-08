import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { cache, Suspense } from "react";
import { LandingMotion } from "@/components/landing-visual";
import { PublishedPaneCarousel } from "@/components/published-pane-carousel";
import { Platform, Profile } from "@/components/profile";
import { Action, Brand, Icon, Mark, type Glyph } from "@/components/ui";
import { examples } from "@/lib/examples";
import { accountId, listPublicPanes } from "@/lib/store";

export const metadata: Metadata = {
  title: { absolute: "Pane — A page for all your links" },
  description: "Build a personal link-in-bio homepage for your work, socials, and community. Make it yours in Pane Studio, then share one URL.",
  openGraph: {
    title: "Pane — A page for all your links",
    description: "Build a personal link-in-bio homepage, make it yours, and share one URL.",
    type: "website",
    images: [{ url: "/images/mika-cover.webp", alt: "Illustrated landscape on an artist’s Pane" }],
  },
};

const steps = [
  { title: "Set up your profile", icon: "user", copy: "Pick what you do and add your name, photo, and a short bio." },
  { title: "Make it yours in Studio", icon: "palette", copy: "Add your links, try a theme, and see how the layout looks on a phone." },
  { title: "Publish your page", icon: "upRight", copy: "Share your Pane wherever people find you. Update it anytime the links change." },
] satisfies { title: string; icon: Glyph; copy: string }[];

const getPublicPanes = cache(async () => {
  await io();
  return listPublicPanes().catch(() => null);
});

async function HomeAccountLinks({ area }: { area: "header" | "primary" | "demo" | "footer" | "nav" }) {
  const signedIn = Boolean(await accountId());
  if (area === "primary") return <Action href={signedIn ? "/studio" : "/start"} arrow>{signedIn ? "Open Studio" : "Create your Pane"}</Action>;
  if (area === "demo") return <Action href={signedIn ? "/studio" : "/studio/demo"} secondary arrow>{signedIn ? "Open Studio" : "Try Studio"}</Action>;
  if (area === "nav") return <Link href={signedIn ? "/studio" : "/studio/demo"} className="m-link m-link--bare">Studio</Link>;
  if (area === "footer" || signedIn) return <Link href={signedIn ? "/studio" : "/signin"} className="m-link m-link--bare">{signedIn ? "Open Studio" : "Sign in"}</Link>;
  return <>
    <Link href="/signin" className="m-link m-link--bare">Sign in</Link>
    <Action href="/start">Create your Pane</Action>
  </>;
}

async function PublishedGallery() {
  const panes = await getPublicPanes();
  if (!panes?.length) return <p className="gallery-status">{panes ? "No public Panes to show yet." : "Published Panes are temporarily unavailable."}</p>;

  return <PublishedPaneCarousel panes={panes.map((pane) => ({
    slug: pane.slug, name: pane.name, preview: <Profile pane={pane}/>,
  }))}/>;
}

export default function Home() {
  return <>
    <header className="site-header nav nav--centre">
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="wrap site-header-inner">
        <Brand className="nav__logo"/>
        <nav aria-label="Main navigation" className="site-nav nav-centre">
          <Link href="#examples" className="m-link m-link--bare">Examples</Link>
          <Link href="#how-it-works" className="m-link m-link--bare">How it works</Link>
          <Suspense><HomeAccountLinks area="nav"/></Suspense>
        </nav>
        <div className="site-actions nav__actions">
          <Suspense><HomeAccountLinks area="header"/></Suspense>
        </div>
      </div>
    </header>

    <main id="main" data-landing-motion>
      <div className="hero-sequence">
      <section className="hero hero-editorial" data-enter="" aria-labelledby="hero-title">
        <div className="wrap">
          <div className="hero-copy hero__text">
            <h1 id="hero-title" data-enter-whole="">
              <span className="hero-line"><span>One page.<span className="hero-canvas-mark" aria-hidden="true"><Mark size={56}/></span></span></span>
              <span className="hero-line"><span>All your links.</span></span>
            </h1>
            <p className="hero-description hero__lead">Give your work, socials, and community one home. Make it yours, then share one link.</p>
            <div className="hero-actions btn-row">
              <Suspense><HomeAccountLinks area="primary"/></Suspense>
              <Link href="#examples" className="btn btn--secondary hero-gallery-link">Explore Panes<Icon name="down" size={17}/></Link>
            </div>
          </div>

        </div>
      </section>
      </div>

      <section className="section gallery-section" id="examples" aria-labelledby="gallery-title">
        <div className="wrap">
          <div className="section-lead section-head grid">
            <h2 id="gallery-title" data-reveal="heading">A page for what you do.</h2>
            <p data-reveal="detail">Explore public pages made and published with Pane.</p>
          </div>
          <div className="gallery-sequence">
            <div className="gallery-pin">
              <Suspense fallback={<p className="gallery-status" role="status">Loading published Panes…</p>}><PublishedGallery/></Suspense>
            </div>
          </div>
        </div>
      </section>

      <section className="section workflow-section" id="how-it-works" aria-labelledby="workflow-title">
        <div className="wrap">
          <h2 id="workflow-title" data-reveal="heading">Build your page in Studio.</h2>
          <div className="workflow-grid grid">
            <div>
              <ol className="workflow-steps">
                {steps.map(({ title, copy, icon }) => <li key={title} data-reveal="detail">
                  <span className="workflow-icon"><Icon name={icon} size={21}/></span>
                  <div><h3>{title}</h3><p>{copy}</p></div>
                </li>)}
              </ol>
              <Suspense><HomeAccountLinks area="demo"/></Suspense>
            </div>
            <div className="workflow-stage" data-visual="app" data-ui="studio" data-reveal="panel">
              <div className="app-frame workflow-window">
                <div className="workflow-bar"><Mark size={15}/>Studio<span><i/>Live preview</span></div>
                <div className="workflow-editor">
                  <div className="workflow-mock-edit">
                    <span>Links</span>
                    {examples[1].sections?.[0]?.items.map((link) => <div key={link.id}><Platform url={link.url} size={15}/><p>{link.title}</p></div>)}
                    <span className="workflow-mock-add"><Icon name="plus" size={14}/>Add a link</span>
                  </div>
                  <div className="workflow-mock-preview"><Profile pane={examples[1]} compact/></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer className="site-footer footer closing">
      <div className="wrap">
        <div className="footer-close">
          <h2 data-reveal="heading">Your links belong<br/>on your page.</h2>
          <Suspense><HomeAccountLinks area="primary"/></Suspense>
        </div>
        <div className="footer-bottom">
          <Brand/>
          <nav aria-label="Footer navigation">
            <Link href="#examples" className="m-link m-link--bare">Examples</Link>
            <Suspense><HomeAccountLinks area="nav"/><HomeAccountLinks area="footer"/></Suspense>
          </nav>
        </div>
      </div>
    </footer>
    <LandingMotion/>
  </>;
}
