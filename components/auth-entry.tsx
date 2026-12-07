import { redirect } from "next/navigation";
import { Auth } from "@/components/auth";
import { accountId } from "@/lib/store";

export async function AuthEntry({ mode }: { mode: "signin" | "signup" }) {
  if (await accountId()) redirect("/studio");
  return <Auth mode={mode}/>;
}
