import { getLinkMetadata } from "@/lib/link-metadata";
import { detectIntegration } from "@/lib/integrations";
import { accountId } from "@/lib/store";

export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get("url") || "";
  const detected = url.length <= 2048 ? detectIntegration(url) : null;
  if (detected?.platform !== "spotify" || !detected.player) return Response.json({}, { status: 400 });
  const metadata = await getLinkMetadata(detected.url);
  return Response.json(metadata, { headers: { "Cache-Control": metadata.title || metadata.image ? "public, max-age=600, s-maxage=3600" : "no-store" } });
}

export async function POST(request: Request) {
  if (!(await accountId())) return Response.json({}, { status: 401 });
  const body = await request.json().catch(() => null);
  if (typeof body?.url !== "string" || !body.url.trim() || body.url.length > 2048) return Response.json({}, { status: 400 });
  return Response.json(await getLinkMetadata(body.url));
}
