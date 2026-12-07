import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

export async function GET(request: Request) {
  const address = new URL(request.url);
  const code = address.searchParams.get("code");
  const flowId = address.searchParams.get("sb_flow_id") ?? undefined;
  const client = code && process.env.PANE_AUTH_PROVIDER !== "local" ? await supabaseServer() : null;
  if (client && code) {
    let recovery = false;
    const { data: listener } = client.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") recovery = true;
    });
    const { data, error } = await client.auth.exchangeCodeForSession(code, { flowId });
    listener.subscription.unsubscribe();
    if (!error && data.user && recovery) {
      (await cookies()).set("pane_recovery", data.user.id, {
        httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 600, path: "/",
      });
      return NextResponse.redirect(new URL("/reset-password/new", address));
    }
  }
  return NextResponse.redirect(new URL("/reset-password/new?expired=1", address));
}
