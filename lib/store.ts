import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import * as local from "./sqlite-store";
import { supabaseConfig, supabaseServer } from "./supabase";
import { parsePane } from "./validate-pane";
import type { Pane } from "./pane";

const usesCloudStorage = () => process.env.PANE_STORAGE === "supabase";
const usesLocalAuth = () => process.env.PANE_AUTH_PROVIDER === "local" || !supabaseConfig();

function requireConfig() {
  const config = supabaseConfig();
  if (!config) throw new Error("Supabase storage requires a project URL and publishable key.");
  return config;
}

export const accountId = cache(async () => {
  if (usesLocalAuth()) return local.accountId();
  const client = await supabaseServer();
  const { data } = await client!.auth.getUser();
  return data.user?.id ?? null;
});

export async function authenticate(email: string, password: string, create: boolean) {
  if (usesLocalAuth()) return { error: await local.authenticate(email, password, create) };
  const client = (await supabaseServer())!;
  const result = create
    ? await client.auth.signUp({ email, password })
    : await client.auth.signInWithPassword({ email, password });
  return { error: result.error?.message ?? "", confirmationRequired: create && !result.error && !result.data.session };
}

export async function signOut() {
  if (usesLocalAuth()) return local.signOut();
  const client = (await supabaseServer())!;
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw error;
}

export async function readDraft(account: string | number) {
  if (!usesCloudStorage()) return local.readDraft(local.localId(account));
  if (typeof account !== "string") throw new Error("Supabase storage requires Supabase Auth.");
  const client = (await supabaseServer())!;
  const { data, error } = await client.from("pane_drafts").select("draft,slug").eq("owner", account).maybeSingle();
  if (error) throw error;
  const draft = parsePane(data?.draft, true);
  if (!draft) return null;
  const published = await readPublic(draft.slug);
  return { draft, published: published ?? (draft.settings?.visibility === "private" ? draft : null) };
}

export async function savePane(account: string | number, pane: Pane, publish: boolean, previousSlug = pane.slug) {
  if (!usesCloudStorage()) return local.savePane(local.localId(account), pane, publish, previousSlug);
  if (typeof account !== "string") throw new Error("Supabase storage requires Supabase Auth.");
  const client = (await supabaseServer())!;
  const result = previousSlug !== pane.slug
    ? await client.rpc("rename_pane", { page: pane, previous_slug: previousSlug })
    : publish && pane.settings?.visibility === "private"
    ? await client.rpc("save_private_pane", { page: pane })
    : await client.rpc("save_pane", { page: pane, make_public: publish });
  const { data, error } = result;
  if (error) throw error;
  return data === true;
}

export async function readPublic(slug: string) {
  if (!usesCloudStorage()) {
    const pane = local.readPublic(slug);
    return pane?.settings?.visibility === "private" ? null : pane;
  }
  const { url, key } = requireConfig();
  const client = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const { data, error } = await client.from("pane_public_pages").select("published").eq("slug", slug).maybeSingle();
  if (error) throw error;
  return parsePane(data?.published);
}

export async function listPublicPanes(limit = 3): Promise<Pane[]> {
  if (!usesCloudStorage()) return local.listPublicPanes(limit);
  const { url, key } = requireConfig();
  const client = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const query = () => client.from("pane_public_pages").select("published")
    .or("published->settings->>visibility.is.null,published->settings->>visibility.eq.public");
  const ordered = await query().order("first_published_at", { ascending: true, nullsFirst: true }).order("slug").limit(limit);
  const { data, error } = ordered.error?.code === "42703" ? await query().order("slug").limit(limit) : ordered;
  if (error) throw error;
  return (data ?? []).flatMap(({ published }) => {
    const pane = parsePane(published);
    return pane && (!pane.settings || pane.settings.visibility === "public") ? [pane] : [];
  });
}

export async function recordMetric(slug: string, event: "view" | "session" | "click") {
  if (!usesCloudStorage()) return local.recordMetric(slug, event);
  const { url, key } = requireConfig();
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await client.rpc("record_pane_metric", { page_slug: slug, event_kind: event });
  if (error) throw error;
}

export async function readMetrics(account: string | number): Promise<{ views: number; clicks: number; sessions: number } | null> {
  if (!usesCloudStorage()) return local.readMetrics(local.localId(account));
  const client = (await supabaseServer())!;
  const { data, error } = await client.rpc("read_pane_metrics");
  return error ? null : data?.[0] ?? null;
}
