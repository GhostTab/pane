import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthEntry } from "@/components/auth-entry";
import { RouteLoading } from "@/components/route-loading";

export const metadata: Metadata = { title: "Sign in" };
export default function SignIn() {
  return <Suspense fallback={<RouteLoading label="Opening sign in" variant="form"/>}><AuthEntry mode="signin"/></Suspense>;
}
