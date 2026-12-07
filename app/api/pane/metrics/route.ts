import { isSlug } from "@/lib/pane";
import { recordMetric } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.slug !== "string" || !isSlug(body.slug) ||
    (body.event !== "view" && body.event !== "session" && body.event !== "click")) return new Response(null, { status: 400 });
  try {
    await recordMetric(body.slug, body.event);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
