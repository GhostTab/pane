import type { Metadata } from "next";
import { Suspense } from "react";
import { RouteLoading } from "@/components/route-loading";
import { Studio } from "@/components/studio";
import { examples } from "@/lib/examples";
import { emptyPane } from "@/lib/pane";

export const metadata: Metadata = { title: "Try Studio" };

async function Demo({ searchParams }: Pick<PageProps<"/studio/demo">, "searchParams">) {
  const blank = (await searchParams).blank === "1";
  return <Studio initial={blank ? { ...emptyPane(), slug: "preview" } : { ...examples[0], theme: "cosmic" }} demo/>;
}

export default function StudioDemo({ searchParams }: PageProps<"/studio/demo">) {
  return <Suspense fallback={<RouteLoading label="Opening the demo"/>}><Demo searchParams={searchParams}/></Suspense>;
}
