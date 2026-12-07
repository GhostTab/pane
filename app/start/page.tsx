import type { Metadata } from "next";
import { Auth } from "@/components/auth";

export const metadata: Metadata = { title: "Create an account" };
export default function Start() {
  return <Auth mode="signup"/>;
}
