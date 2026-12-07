import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { slugForDomain } from "@/lib/custom-domains";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/") {
    const host = request.headers.get("host")?.split(":")[0] ?? request.nextUrl.hostname;
    const slug = slugForDomain(host);
    if (slug) {
      const destination = request.nextUrl.clone();
      destination.pathname = `/p/${slug}`;
      return NextResponse.rewrite(destination);
    }
  }
  const url = process.env.PANE_SUPABASE_URL;
  const key = process.env.PANE_SUPABASE_PUBLISHABLE_KEY;
  let response = NextResponse.next({ request });
  if (process.env.PANE_AUTH_PROVIDER === "local" || !url || !key || !request.cookies.getAll().some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"))) return response;

  const client = createServerClient(url, key, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        response.headers.set("Cache-Control", "private, no-store");
      },
    },
  });
  await client.auth.getClaims();
  return response;
}

export const config = { matcher: ["/", "/signin", "/start", "/studio", "/onboarding", "/api/pane", "/api/pane/link-preview"] };
