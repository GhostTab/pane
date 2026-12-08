import { RouteLoading } from "@/components/route-loading";
import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Profile } from "@/components/profile";
import { Share } from "@/components/share";
import { PaneMetrics } from "@/components/pane-metrics";
import { examples } from "@/lib/examples";
import { domainForSlug } from "@/lib/custom-domains";
import { isSlug, themes } from "@/lib/pane";
import { readPublic } from "@/lib/store";
import { cache } from "react";

type RouteProps = { params: Promise<{ slug: string }> };

const findPane = cache(async (slug: string) => {
  if (!isSlug(slug)) return null;
  const example = examples.find((page) => page.slug === slug);
  if (example) return example;
  await io();
  return readPublic(slug);
});

export function generateStaticParams() {
  return examples.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const pane = await findPane((await params).slug);
  if (!pane) return { title: "Page unavailable" };
  return {
    title: pane.settings?.seoTitle || pane.name,
    description: pane.settings?.seoDescription || pane.bio || `Visit ${pane.name}’s links on Pane.`,
    robots: pane.settings?.visibility === "unlisted" ? { index: false, follow: false } : undefined,
    openGraph: { title: pane.settings?.seoTitle || pane.name, description: pane.settings?.seoDescription || pane.bio || `Visit ${pane.name}’s Pane.`, type: "website" },
  };
}

async function PublishedProfile({ params }: RouteProps) {
  const pane = await findPane((await params).slug);
  if (!pane) notFound();
  const [themeGround, themeInk] = themes[pane.theme].colors;
  const ground = pane.appearance?.ground ?? themeGround;
  const ink = pane.appearance?.ink ?? themeInk;
  const example = examples.some((entry) => entry.slug === pane.slug);
  return <div className="public-page-ground" style={{ background: ground, color: ink }}><main id="main" className="public-page" data-example={example || undefined} data-enter="">
    <div className="public-page-tools">{example && <span className="public-example-label">Example by Pane</span>}<Share path={domainForSlug(pane.slug) || `/p/${pane.slug}`}/></div>
    {example ? <Profile pane={pane} publicPage/> :
      <PaneMetrics slug={pane.slug}><Profile pane={pane} publicPage/></PaneMetrics>}
  </main></div>;
}

export default function PublicPage({ params }: RouteProps) {
  return <Suspense fallback={<RouteLoading label="Opening page" variant="profile"/>}><PublishedProfile params={params}/></Suspense>;
}
