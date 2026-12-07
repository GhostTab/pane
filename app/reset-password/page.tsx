import type { Metadata } from "next";
import { Auth } from "@/components/auth";

export const metadata: Metadata = { title: "Reset your password" };

export default function ResetPassword() {
  return <Auth mode="recovery"/>;
}
