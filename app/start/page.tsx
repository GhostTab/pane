import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthEntry } from "@/components/auth-entry";
import { RouteLoading } from "@/components/route-loading";

export const metadata: Metadata = { title: "Create an account" };
export default function Start() {
  return <Suspense fallback={<RouteLoading label="Opening sign up" variant="form"/>}><AuthEntry mode="signup"/></Suspense>;
}
