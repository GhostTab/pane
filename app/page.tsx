import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { cache, Suspense } from "react";
import { HomeHeader } from "@/components/home-header";
import { LandingMotion } from "@/components/landing-visual";
import { ExpressionStudy, StudioStudy } from "@/components/landing-studies";
import { PublishedPaneCarousel } from "@/components/published-pane-carousel";
import { Profile } from "@/components/profile";
import { Action, Icon } from "@/components/ui";
import type { Pane } from "@/lib/pane";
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

const getPublicPanes = cache(async () => {
  await io();
  return listPublicPanes(12).catch(() => null);
});

async function HeroPanes() {
  const panes = (await getPublicPanes())?.slice(0, 3);
  if (!panes?.length) return null;
  return <div className="landing-hero-panes" data-count={panes.length}>
    {panes.map((pane) => <div key={pane.slug}>
      <div inert><Profile pane={pane} compact/></div>
      <Link className="landing-hero-pane-link" aria-label={`Open ${pane.name}’s Pane`} href={`/p/${pane.slug}`}/>
    </div>)}
  </div>;
}

async function PublishedSpecimen({ section }: { section: "expression" | "canvas" }) {
  const panes = await getPublicPanes();
  const pane = panes?.find((entry) => entry.avatar && entry.cover) ?? panes?.[0];
  if (!pane) return <p className="gallery-status">{panes ? "No public Panes to show yet." : "Published Panes are temporarily unavailable."}</p>;
  if (section === "expression") return <ExpressionStudy pane={pane}/>;
  return <figure className="canvas-profile">
    <div className="canvas-preview" inert><Profile pane={pane}/></div>
    <figcaption><Link href={`/p/${pane.slug}`}>{pane.name}’s Pane <Icon name="upRight" size={16}/></Link></figcaption>
  </figure>;
}

function PaneExhibit({ pane }: { pane: Pane }) {
  return <article className="pane-exhibit">
    <div className="pane-exhibit-preview" inert><Profile pane={pane} compact/></div>
    <Link className="pane-exhibit-link" href={`/p/${pane.slug}`}>
      <span><strong>{pane.name}</strong><small>{pane.role}</small></span><Icon name="upRight" size={18}/>
    </Link>
  </article>;
}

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

  return <>
    <div className="discovery-grid">{panes.slice(0, 3).map((pane) => <PaneExhibit key={pane.slug} pane={pane}/>)}</div>
    {panes.length > 3 && <details className="discovery-more">
      <summary>Explore more published Panes</summary>
      <div className="discovery-grid">{panes.slice(3).map((pane) => <PaneExhibit key={pane.slug} pane={pane}/>)}</div>
    </details>}
  </>;
}

async function FeaturedPanes() {
  const panes = await getPublicPanes();
  if (!panes?.length) return <p className="gallery-status">{panes ? "No public Panes to show yet." : "Published Panes are temporarily unavailable."}</p>;
  return <PublishedPaneCarousel panes={panes.slice(0, 3).map((pane) => ({
    slug: pane.slug, name: pane.name, preview: <Profile pane={pane}/>,
  }))}/>;
}

export default function Home() {
  return <>
    <HomeHeader
      studioLink={<Suspense><HomeAccountLinks area="nav"/></Suspense>}
      actions={<Suspense><HomeAccountLinks area="header"/></Suspense>}
    />

    <main id="main" data-landing-motion>
      <div className="hero-sequence">
      <section className="hero hero-editorial" data-enter="" aria-labelledby="hero-title">
        <div className="wrap landing-hero-grid">
          <div className="hero-copy hero__text">
            <h1 id="hero-title" data-enter-whole="">
              <span className="hero-line"><span>The internet,</span></span>
              <span className="hero-line"><span>made personal.</span></span>
            </h1>
            <p className="hero-description hero__lead">A space for everything that makes you, you.</p>
            <div className="hero-actions btn-row">
              <Suspense><HomeAccountLinks area="primary"/></Suspense>
              <Link href="#examples" className="btn btn--secondary hero-gallery-link">Explore Panes<Icon name="down" size={17}/></Link>
            </div>
          </div>
          <Suspense><HeroPanes/></Suspense>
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
              <Suspense fallback={<p className="gallery-status" role="status">Loading published Panes…</p>}><FeaturedPanes/></Suspense>
            </div>
          </div>
        </div>
      </section>

      <section className="section expression-section" id="expressions" aria-labelledby="expression-title">
        <div className="wrap">
          <h2 id="expression-title">One person. Infinite expressions.</h2>
          <Suspense><PublishedSpecimen section="expression"/></Suspense>
        </div>
      </section>

      <section className="section canvas-section" id="canvas" aria-labelledby="canvas-title">
        <div className="wrap canvas-layout">
          <div><h2 id="canvas-title">Everything you are, without fitting into a box.</h2>
            <p>Put the work, the playlist, and the places people can find you on the same page.</p></div>
          <Suspense><PublishedSpecimen section="canvas"/></Suspense>
        </div>
      </section>

      <section className="section workflow-section landing-behind" id="how-it-works" aria-labelledby="workflow-title">
        <div className="wrap">
          <div className="section-lead section-head grid">
            <h2 id="workflow-title">Behind the creation.</h2>
            <p>Start with a blank Pane. Add a block, move it around, or change the whole layout in the live editor.</p>
          </div>
          <StudioStudy/>
          <Suspense><HomeAccountLinks area="demo"/></Suspense>
        </div>
      </section>

      <section className="section discovery-section" id="discover" aria-labelledby="discover-title">
        <div className="wrap">
          <div className="section-lead section-head grid">
            <h2 id="discover-title">Discover something different.</h2>
            <p>Explore real pages made and published with Pane.</p>
          </div>
          <Suspense fallback={<p className="gallery-status" role="status">Loading published Panes…</p>}><PublishedGallery/></Suspense>
        </div>
      </section>

    </main>

    <footer className="site-footer footer closing">
      <div className="wrap">
        <div className="footer-close">
          <h2>The internet wasn’t meant to look the same.<br/>Neither were you.</h2>
          <Suspense><HomeAccountLinks area="primary"/></Suspense>
        </div>
        <Link className="landing-wordmark" href="/" aria-label="Pane home">Pane</Link>
        <div className="footer-bottom">
          <nav aria-label="Footer navigation">
            <Link href="#examples" className="m-link m-link--bare">Examples</Link>
            <Link href="#discover" className="m-link m-link--bare">Discover</Link>
            <Suspense><HomeAccountLinks area="nav"/><HomeAccountLinks area="footer"/></Suspense>
          </nav>
        </div>
      </div>
    </footer>
    <LandingMotion/>
  </>;
}
