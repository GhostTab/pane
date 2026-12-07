import { examples } from "@/lib/examples";
import { domainForSlug } from "@/lib/custom-domains";
import { parsePane } from "@/lib/validate-pane";
import { accountId, savePane } from "@/lib/store";

export async function PUT(request: Request) {
  const owner = await accountId();
  if (!owner) return Response.json({ error: "Sign in to save your page." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const pane = parsePane(body?.pane, body?.publish !== true);
  if (!pane) return Response.json({ error: "Check your profile and give every link a title and a valid URL." }, { status: 400 });
  const publish = body.publish === true;
  const nextSlug = publish ? pane.settings?.username ?? pane.slug : pane.slug;
  if (nextSlug !== pane.slug && (domainForSlug(pane.slug) || domainForSlug(nextSlug))) {
    return Response.json({ error: "Remove the custom domain assignment before changing to or from this username." }, { status: 409 });
  }
  const updated = { ...pane, slug: nextSlug };
  if (examples.some((example) => example.slug === nextSlug) || !(await savePane(owner, updated, publish, pane.slug))) {
    return Response.json({ error: "That page address is already in use. Try another." }, { status: 409 });
  }
  return Response.json({ pane: updated });
}
