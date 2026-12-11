import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { cache, Suspense } from "react";
import { HomeHeader } from "@/components/home-header";
import { LandingMotion } from "@/components/landing-visual";
import { AudienceStudy, ExpressionStudy, StudioStudy } from "@/components/landing-studies";
import { Profile } from "@/components/profile";
import { Action, Icon, Mark, ProfileImage } from "@/components/ui";
import { examples } from "@/lib/examples";
import { paneSections, visiblePane, type Pane } from "@/lib/pane";
import { accountId, listPublicPanes } from "@/lib/store";

export const metadata: Metadata = {
  title: { absolute: "Pane — Your world, in one Pane" },
  description: "Bring your links, work, and interests together on a personal page you can make your own.",
};

const getPublicPanes = cache(async () => {
  await io();
  return listPublicPanes(12).then((panes) => panes.map(visiblePane)).catch(() => null);
});

async function AccountLinks({ area }: { area: "header" | "primary" | "studio" | "footer" | "mobile" }) {
  const signedIn = Boolean(await accountId());
  if (area === "mobile") return signedIn ? null : <Link className="site-nav-signin" href="/signin">Sign in</Link>;
  if (area === "studio") return <Link href={signedIn ? "/studio" : "/studio/demo?blank=1"}>Studio</Link>;
  if (area === "footer") return <Link href={signedIn ? "/studio" : "/signin"}>{signedIn ? "Open Studio" : "Sign in"}</Link>;
  return <>
    {area === "header" && !signedIn && <Link href="/signin">Sign in</Link>}
    <Action href={signedIn ? "/studio" : "/start"} arrow={area === "primary"}>{signedIn ? "Open Studio" : "Create your Pane"}</Action>
  </>;
}

function SectionLabel({ children }: { children: string }) {
  return <p className="home-label"><Mark size={14}/>{children}</p>;
}

function ProfileWindow({ pane, compact = false }: { pane: Pane; compact?: boolean }) {
  return <div className="home-profile-window" inert><Profile pane={pane} compact={compact}/></div>;
}

function PaneUnavailable({ panes }: { panes: Pane[] | null }) {
  return <p>{panes ? "No public Panes to show yet." : "Published Panes are temporarily unavailable."}</p>;
}

function paneBackdrop(pane: Pane): CSSProperties | undefined {
  const image = pane.cover || pane.avatar;
  return image ? { "--pane-editorial-image": `url(${JSON.stringify(image)})` } as CSSProperties : undefined;
}

async function Community() {
  const panes = await getPublicPanes();
  if (!panes?.length) return <PaneUnavailable panes={panes}/>;
  const cards = (entries: Pane[]) => entries.map((pane) => <article className="home-community-card" key={pane.slug}>
    <ProfileWindow pane={pane} compact/>
    <Link href={`/p/${pane.slug}`}><span><strong>{pane.name}</strong><small>{pane.role}</small></span><Icon name="upRight" size={20}/></Link>
  </article>);
  return <>
    <div className="home-community-grid">{cards(panes.slice(0, 3))}</div>
    {panes.length > 3 && <details className="home-community-more"><summary>Explore more published Panes</summary><div className="home-community-grid">{cards(panes.slice(3))}</div></details>}
  </>;
}

async function HeroFan() {
  const panes = await getPublicPanes();
  if (!panes?.length) return null;
  const seen = new Set<string>();
  const unique = (entries: { pane: Pane; image: string }[]) => entries.filter(({ image, pane }) => {
    const key = image || pane.slug;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const slides = unique(panes.map((pane) => ({ pane, image: pane.cover || pane.avatar })).concat(
    panes.flatMap((pane) => [pane.avatar, ...paneSections(pane).filter((section) => !section.hidden)
      .flatMap((section) => section.items.filter((item) => !item.hidden).map((item) => item.kind === "image" ? item.image : item.metadata?.image))]
      .filter((image): image is string => Boolean(image)).map((image) => ({ pane, image }))),
  )).slice(0, 5);
  const slots = [[3], [2, 4], [2, 3, 4], [1, 2, 4, 5], [1, 2, 3, 4, 5]][slides.length - 1];
  return <div className="home-hero-fan">
    {slides.map(({ pane, image }, index) => <div className="home-fan-panel" data-slot={slots[index]} key={image || pane.slug}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image ? <img className="home-fan-live-image" src={image} alt="" width="512" height="640"/> : <ProfileWindow pane={pane} compact/>}
      <Link href={`/p/${pane.slug}`} aria-label={`Open ${pane.name}’s published Pane`}/>
    </div>)}
  </div>;
}

const process = [
  { title: "Create your Pane.", copy: "Start with a name, a short bio, and a photo.", kind: "create" },
  { title: "Make it yours.", copy: "Arrange your blocks and choose how the page looks.", kind: "design" },
  { title: "Publish your world.", copy: "When the preview feels right, publish your page.", kind: "publish" },
  { title: "Share anywhere.", copy: "Put your Pane link in a bio, email signature, or wherever people find you.", kind: "share" },
] as const;

function ProcessVisual({ kind, pane }: { kind: typeof process[number]["kind"]; pane: Pane }) {
  if (kind === "create") return <div className="home-process-create" aria-hidden="true">
    <ProfileImage source={pane.avatar} name={pane.name} width={120}/>
    <div><span>Display name</span><strong>{pane.name}</strong>{pane.bio && <><span>Bio</span><strong>{pane.bio}</strong></>}</div>
  </div>;
  if (kind === "design") return <ProfileWindow pane={{ ...pane, theme: "cosmic", layout: "bento", headerLayout: "banner" }} compact/>;
  if (kind === "publish") return <ProfileWindow pane={pane} compact/>;
  return <div className="home-process-share"><Mark size={34}/><p>{pane.name}’s Pane</p>
    <Link href={`/p/${pane.slug}`} className="btn btn--secondary">/p/{pane.slug}<Icon name="upRight" size={16}/></Link>
  </div>;
}

async function PublishedShowcase({ section }: { section: "effect" | "audience" | "expression" | "features" }) {
  const panes = await getPublicPanes();
  if (section === "features") {
    const published = panes ?? [];
    const publicExamples = [...examples].sort((first, second) => Number(Boolean(second.cover)) - Number(Boolean(first.cover)));
    const featured = [...published, ...publicExamples.filter((example) => !published.some(({ slug }) => slug === example.slug))].slice(0, 3);
    const features = ["Typography", "Cover layouts", "Modular blocks"] as const;
    const previews = featured.map((entry, index): Pane => {
      if (index === 0) return { ...entry, theme: "black", layout: "classic", appearance: { heading: { family: "Instrument Serif" } } };
      if (index === 1) return { ...entry, theme: "paper", layout: "editorial", headerLayout: entry.cover ? "banner" : "classic" };
      return { ...entry, theme: "cosmic", layout: "bento", sections: paneSections(entry).map((group) => ({ ...group, layout: "bento" })) };
    });
    return <div className="home-feature-stack">
      {featured.map((entry, index) => <div key={entry.slug} style={paneBackdrop(entry)}>
        <Link className="home-feature-label" href={`/p/${entry.slug}`}>
          {features[index]}
          <small>{entry.name}{index >= published.length ? " · Pane example" : ""}</small>
        </Link>
        <ProfileWindow pane={previews[index]} compact/>
      </div>)}
    </div>;
  }
  if (!panes?.length) return <PaneUnavailable panes={panes}/>;
  const pane = panes.find(({ cover, avatar }) => cover && avatar) ?? panes[0];
  if (section === "audience") return <AudienceStudy panes={panes}/>;
  if (section === "expression") return <ExpressionStudy pane={pane}/>;
  const items = paneSections(pane).filter((entry) => !entry.hidden).flatMap((entry) => entry.items.filter((item) => !item.hidden && item.title)).slice(0, 3);
  const source = pane.cover || pane.avatar;
  return <div className="home-effect-stage">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {source && <img className="home-effect-image" src={source} alt="" width="400" height="280" loading="lazy"/>}
    {items.length > 0 && <div className="home-effect-slips" aria-hidden="true">{items.map((item) => <span key={item.id}><Icon name="link"/> {item.title}</span>)}</div>}
    <ProfileWindow pane={pane} compact/>
  </div>;
}

async function ProcessSteps() {
  const pane = (await getPublicPanes())?.[0];
  return <ol>{process.map(({ title, copy, kind }, index) => <li key={kind} data-home-scene>
    <span className="home-step-number" aria-hidden="true">0{index + 1}</span>
    <div><h3>{title}</h3><p>{copy}</p></div>
    {pane && <div className={`home-step-visual home-step-${kind}`} style={paneBackdrop(pane)}><ProcessVisual kind={kind} pane={pane}/></div>}
  </li>)}</ol>;
}

export default function Home() {
  return <>
    <HomeHeader studioLink={<Suspense><AccountLinks area="studio"/><AccountLinks area="mobile"/></Suspense>} actions={<Suspense><AccountLinks area="header"/></Suspense>}/>
    <aside className="home-scroll-dock" aria-label="Quick actions">
      <Suspense><AccountLinks area="primary"/></Suspense>
      <Link href="#how-it-works">See how it works</Link>
    </aside>
    <main id="main" className="pane-home" data-landing-motion>
      <section className="home-hero" aria-labelledby="home-title">
        <div className="wrap home-hero-copy">
          <SectionLabel>Personal website studio</SectionLabel>
          <h1 id="home-title"><span><span>Your world,</span></span><span><span>in one Pane.</span></span></h1>
          <p>Everything you create, love, and share, brought together in a space that’s uniquely yours.</p>
          <Suspense><AccountLinks area="primary"/></Suspense>
        </div>
        <Suspense fallback={<div className="home-hero-fan" aria-hidden="true"/>}><HeroFan/></Suspense>
      </section>

      <section className="wrap home-effect home-section" data-home-scene aria-labelledby="effect-title">
        <div className="home-editorial-heading">
          <SectionLabel>The Pane Effect</SectionLabel>
          <div><h2 id="effect-title">From everywhere to one place. <span>Bring your work, links, and media together on a page that feels like you.</span></h2></div>
        </div>
        <Suspense><PublishedShowcase section="effect"/></Suspense>
      </section>

      <section className="home-audience home-section" id="examples" data-home-scene aria-labelledby="audience-title">
        <div className="wrap">
          <SectionLabel>A page for what you do</SectionLabel>
          <h2 id="audience-title">Made for every personality.</h2>
          <Suspense><PublishedShowcase section="audience"/></Suspense>
        </div>
      </section>

      <section className="wrap home-section home-process" id="how-it-works" aria-labelledby="process-title">
        <div className="home-editorial-heading"><SectionLabel>How it works</SectionLabel><h2 id="process-title">From a blank page to a place of your own.</h2></div>
        <Suspense><ProcessSteps/></Suspense>
      </section>

      <section className="home-freedom home-section" id="expressions" data-home-scene aria-labelledby="freedom-title">
        <div className="wrap"><SectionLabel>Creative freedom</SectionLabel><h2 id="freedom-title">Same you. Different expression.</h2>
          <Suspense><PublishedShowcase section="expression"/></Suspense>
        </div>
      </section>

      <section className="wrap home-section home-studio" id="studio-features" data-home-scene aria-labelledby="studio-title">
        <div className="home-editorial-heading"><SectionLabel>Studio features</SectionLabel>
          <div><h2 id="studio-title">See the page as you make it.</h2><p>Try themes, typography, and individual block settings in the live editor. The preview changes as you work.</p></div>
        </div>
        <Suspense><PublishedShowcase section="features"/></Suspense>
        <details className="home-studio-details"><summary>Try the live editor</summary><StudioStudy/></details>
        <Link className="btn btn--secondary" href="/studio/demo?blank=1">Open the Studio demo <Icon name="upRight" size={16}/></Link>
      </section>

      <section className="home-community home-section" id="discover" data-home-scene aria-labelledby="community-title">
        <div className="wrap">
          <div className="home-editorial-heading"><SectionLabel>Explore the community</SectionLabel><h2 id="community-title">Out in the world.</h2></div>
          <Suspense fallback={<p role="status">Loading published Panes…</p>}><Community/></Suspense>
        </div>
      </section>
    </main>
    <footer className="site-footer home-footer">
      <div className="wrap">
        <div className="home-footer-close"><Mark size={48}/><h2>Open a window into your world.</h2><Suspense><AccountLinks area="primary"/></Suspense></div>
        <div className="home-footer-nav"><Link href="/" className="home-footer-wordmark" aria-label="Pane home">Pane</Link>
          <nav aria-label="Footer navigation"><Link href="#examples">Examples</Link><Link href="#how-it-works">How it works</Link><Link href="#discover">Community</Link>
            <Suspense><AccountLinks area="studio"/><AccountLinks area="footer"/></Suspense>
          </nav>
        </div>
      </div>
    </footer>
    <LandingMotion/>
  </>;
}
