import { RouteLoading } from "@/components/route-loading";
import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Studio } from "@/components/studio";
import { domainForSlug } from "@/lib/custom-domains";
import { accountId, readDraft, readMetrics } from "@/lib/store";

export const metadata: Metadata = { title: "Studio" };

async function Workspace() {
  const owner = await accountId();
  if (!owner) redirect("/signin");
  const [page, metrics] = await Promise.all([readDraft(owner), readMetrics(owner)]);
  if (!page) redirect("/onboarding");
  return <Studio initial={page.draft} initialPublished={page.published} metrics={metrics} customDomain={domainForSlug(page.draft.slug)}/>;
}

export default function StudioPage() {
  return <Suspense fallback={<RouteLoading label="Opening Studio" variant="studio"/>}><Workspace/></Suspense>;
}
