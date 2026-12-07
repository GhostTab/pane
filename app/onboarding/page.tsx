import { RouteLoading } from "@/components/route-loading";
import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Onboarding } from "@/components/onboarding";
import { accountId, readDraft } from "@/lib/store";
import { roles, type Role } from "@/lib/pane";

export const metadata: Metadata = { title: "Set up your page" };

async function Setup({ searchParams }: PageProps<"/onboarding">) {
  const owner = await accountId();
  if (!owner) redirect("/start");
  if (await readDraft(owner)) redirect("/studio");
  const { category } = await searchParams;
  const initialRole = typeof category === "string" && Object.hasOwn(roles, category) ? category as Role : undefined;
  return <Onboarding storageKey={`pane:setup:${owner}`} initialRole={initialRole}/>;
}

export default function OnboardingPage(props: PageProps<"/onboarding">) {
  return <Suspense fallback={<RouteLoading label="Loading page setup" variant="form"/>}><Setup {...props}/></Suspense>;
}
