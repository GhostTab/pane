import type { Metadata } from "next";
import { Suspense } from "react";
import { Auth } from "@/components/auth";

export const metadata: Metadata = { title: "Choose a new password" };

async function ResetForm({ searchParams }: PageProps<"/reset-password/new">) {
  const expired = (await searchParams).expired === "1";
  return <Auth mode="update" initialError={expired ? "This reset link is invalid or expired. Request a new link below." : undefined}/>;
}

export default function NewPassword(props: PageProps<"/reset-password/new">) {
  return <Suspense fallback={<main id="main" className="route-loading">Opening password reset…</main>}><ResetForm {...props}/></Suspense>;
}
