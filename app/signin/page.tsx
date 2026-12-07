import type { Metadata } from "next";
import { Auth } from "@/components/auth";

export const metadata: Metadata = { title: "Sign in" };
export default function SignIn() {
  return <Auth mode="signin"/>;
}
