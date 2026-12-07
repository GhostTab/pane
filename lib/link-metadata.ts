import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { isIP } from "node:net";
import { detectIntegration, type LinkMetadata } from "./integrations";

function publicIPv4(ip: string) {
  if (isIP(ip) !== 4) return false;
  const [a, b, c] = ip.split(".").map(Number);
  return a > 0 && a < 224 && ![10, 127].includes(a) &&
    !(a === 100 && b >= 64 && b <= 127) && !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && (b === 0 || b === 168 || b === 88 && c === 99)) &&
    !(a === 198 && (b === 18 || b === 19 || b === 51 && c === 100)) &&
    !(a === 203 && b === 0 && c === 113);
}

async function readHtml(url: URL, signal: AbortSignal, redirects = 2): Promise<{ html: string; url: URL; robots: string } | null> {
  if (signal.aborted || url.protocol !== "https:" || url.port || url.username || url.password ||
    isIP(url.hostname) || !url.hostname.includes(".") || /\.(?:local|internal|localhost|test|invalid|example|onion)\.?$/i.test(url.hostname)) return null;
  // Pin the vetted address for the actual TLS connection. Redirects undergo the same checks.
  const [ip] = (await lookup(url.hostname, { family: 4, all: true })).filter(({ address }) => publicIPv4(address));
  if (!ip || signal.aborted) return null;
  const result = await new Promise<{ html?: string; redirect?: string; robots?: string }>((resolve, reject) => {
    const outgoing = request({
      hostname: ip.address, servername: url.hostname, port: 443, path: url.pathname + url.search, signal,
      headers: { Host: url.hostname, Accept: "text/html", "User-Agent": "PaneLinkPreview/1.0" },
    }, (response) => {
      if ([301, 302, 303, 307, 308].includes(response.statusCode || 0) && response.headers.location) {
        resolve({ redirect: response.headers.location });
        response.destroy();
        return;
      }
      if (response.statusCode !== 200 || !response.headers["content-type"]?.startsWith("text/html")) {
        resolve({});
        response.destroy();
        return;
      }
      let html = "";
      response.setEncoding("utf8");
      response.on("error", reject);
      response.on("data", (chunk: string) => {
        html += chunk;
        if (html.length > 160_000 || /<\/head\s*>/i.test(html)) {
          resolve({ html: html.slice(0, 160_000), robots: String(response.headers["x-robots-tag"] ?? "") });
          response.destroy();
        }
      });
      response.on("end", () => resolve({ html, robots: String(response.headers["x-robots-tag"] ?? "") }));
    });
    outgoing.on("error", reject);
    outgoing.end();
  });
  if (result.redirect && redirects) return readHtml(new URL(result.redirect, url), signal, redirects - 1);
  return result.html ? { html: result.html, url, robots: result.robots ?? "" } : null;
}

const entities: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
function clean(input: string | undefined, limit: number) {
  return input?.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (entity, key: string) => {
    if (!key.startsWith("#")) return entities[key.toLowerCase()] ?? entity;
    const value = key[1].toLowerCase() === "x" ? parseInt(key.slice(2), 16) : Number(key.slice(1));
    return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : entity;
  }).replace(/\s+/g, " ").trim().slice(0, limit) || undefined;
}

function secureAsset(input: string | undefined, base: URL) {
  if (!input) return undefined;
  try {
    const url = new URL(input, base);
    return url.protocol === "https:" && !url.username && !url.password && url.href.length <= 2048 ? url.href : undefined;
  } catch { return undefined; }
}

function webMetadata({ html, url, robots }: NonNullable<Awaited<ReturnType<typeof readHtml>>>): LinkMetadata {
  const head = html.split(/<\/head\s*>/i)[0];
  const metadata = new Map<string, string>();
  let favicon: string | undefined;
  for (const tag of head.matchAll(/<(meta|link)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi)) {
    const attributes = new Map([...tag[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
      .map(([, key, double, single, bare]) => [key.toLowerCase(), double ?? single ?? bare]));
    const key = attributes.get("property") || attributes.get("name");
    const value = attributes.get("content");
    if (key && value && !metadata.has(key.toLowerCase())) metadata.set(key.toLowerCase(), value);
    if (!favicon && tag[1].toLowerCase() === "link" && /\bicon\b/i.test(attributes.get("rel") ?? "")) favicon = attributes.get("href");
  }
  const directives = [robots, metadata.get("robots"), metadata.get("panelinkpreview")].join(",").toLowerCase();
  if (/\b(?:nosnippet|max-snippet\s*:\s*0|noarchive|none)\b/.test(directives)) return {};
  return {
    title: clean(metadata.get("og:title") || metadata.get("twitter:title") || head.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1], 140),
    description: clean(metadata.get("og:description") || metadata.get("twitter:description") || metadata.get("description"), 260),
    image: /\b(?:noimageindex|max-image-preview\s*:\s*none)\b/.test(directives) ? undefined : secureAsset(clean(metadata.get("og:image:secure_url") || metadata.get("og:image") || metadata.get("twitter:image"), 2048), url),
    icon: secureAsset(clean(favicon, 2048), url),
  };
}

let spotifyToken: { value: string; expires: number } | undefined;

async function spotifyCatalog(kind: string, id: string, signal: AbortSignal): Promise<LinkMetadata> {
  const clientId = process.env.PANE_SPOTIFY_CLIENT_ID;
  const secret = process.env.PANE_SPOTIFY_CLIENT_SECRET;
  if (!clientId || !secret) return {};
  try {
    if (!spotifyToken || spotifyToken.expires <= Date.now()) {
      const response = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST", signal, cache: "no-store", redirect: "error",
        headers: { Authorization: `Basic ${Buffer.from(`${clientId}:${secret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
        body: "grant_type=client_credentials",
      });
      if (!response.ok) return {};
      const data = await response.json();
      if (typeof data.access_token !== "string" || typeof data.expires_in !== "number") return {};
      spotifyToken = { value: data.access_token, expires: Date.now() + Math.max(0, data.expires_in - 60) * 1000 };
    }
    const endpoint = new URL(`https://api.spotify.com/v1/${kind}s/${id}`);
    const market = process.env.PANE_SPOTIFY_MARKET || "US";
    if (kind !== "artist" && /^[A-Z]{2}$/.test(market)) endpoint.searchParams.set("market", market);
    if (kind === "playlist") endpoint.searchParams.set("fields", "name,images,owner(display_name)");
    const response = await fetch(endpoint, {
      signal, cache: "no-store", redirect: "error", headers: { Authorization: `Bearer ${spotifyToken.value}` },
    });
    if (response.status === 401) spotifyToken = undefined;
    if (!response.ok) return {};
    const data = await response.json();
    const contributors = Array.isArray(data.artists)
      ? data.artists.flatMap((artist: { name?: unknown }) => typeof artist?.name === "string" ? [artist.name] : []).join(", ")
      : data.publisher || data.show?.publisher || data.owner?.display_name;
    return {
      title: typeof data.name === "string" ? clean(data.name, 140) : undefined,
      artist: typeof contributors === "string" ? clean(contributors, 140) : undefined,
      image: secureAsset((kind === "track" ? data.album?.images : data.images)?.[0]?.url, new URL("https://open.spotify.com")),
    };
  } catch { return {}; }
}

async function spotifyMetadata(embedUrl: string, signal: AbortSignal): Promise<LinkMetadata> {
  const [, kind, id] = new URL(embedUrl).pathname.split("/").filter(Boolean);
  if (!kind || !id) return {};
  const canonical = `https://open.spotify.com/${kind}/${id}`;
  const endpoint = new URL("https://open.spotify.com/oembed");
  endpoint.searchParams.set("url", canonical);
  const [catalog, basic] = await Promise.all([
    spotifyCatalog(kind, id, signal),
    fetch(endpoint, { signal, next: { revalidate: 3600 }, redirect: "error" }).then(async (response): Promise<LinkMetadata> => {
      if (!response.ok) return { unavailable: response.status === 404 || response.status === 410 };
      const data = await response.json();
      return { title: typeof data.title === "string" ? clean(data.title, 140) : undefined, image: secureAsset(data.thumbnail_url, endpoint) };
    }).catch((): LinkMetadata => ({})),
  ]);
  const title = catalog.title ?? basic.title;
  const image = catalog.image ?? basic.image;
  return { title, image, artist: catalog.artist, ...(basic.unavailable && !title && { unavailable: true }) };
}

export async function getLinkMetadata(raw: string): Promise<LinkMetadata> {
  const link = detectIntegration(raw);
  if (!link) return {};
  const url = new URL(link.url);
  const signal = AbortSignal.timeout(3400);
  try {
    if (link.platform === "spotify" && link.player) return spotifyMetadata(link.player.src, signal);
    if (link.platform === "github") {
      const [owner, repo] = url.pathname.split("/").filter(Boolean);
      if (!owner || !/^[\w-]+$/.test(owner) || repo && !/^[\w.-]+$/.test(repo)) return {};
      const response = await fetch(`https://api.github.com/${repo ? `repos/${owner}/${repo}` : `users/${owner}`}`, {
        headers: { Accept: "application/vnd.github+json", "User-Agent": "PaneLinkPreview/1.0" },
        signal, redirect: "error", next: { revalidate: 3600 },
      });
      if (!response.ok) return {};
      const data = await response.json();
      const stars = typeof data.stargazers_count === "number" ? `${data.stargazers_count.toLocaleString("en-US")} stars` : "";
      return {
        title: clean(data.full_name || data.name || data.login, 140),
        description: clean(data.description || data.bio, 260),
        icon: secureAsset(data.owner?.avatar_url || data.avatar_url, url),
        detail: [typeof data.language === "string" ? data.language.slice(0, 40) : "", stars].filter(Boolean).join(" · ") || undefined,
      };
    }
    const endpoint = link.platform === "soundcloud" && link.player ? "https://soundcloud.com/oembed"
      : link.platform === "tiktok" && link.player ? "https://www.tiktok.com/oembed"
      : link.platform === "youtube" && link.thumbnail ? "https://www.youtube.com/oembed"
      : link.platform === "instagram" && link.player ? "https://graph.facebook.com/v27.0/instagram_oembed"
      : link.platform === "facebook" && link.player ? `https://graph.facebook.com/v27.0/${link.type === "Video" ? "oembed_video" : "oembed_post"}`
      : "";
    if (endpoint) {
      const api = new URL(endpoint);
      api.search = new URLSearchParams({ url: link.url, ...(link.platform === "instagram" || link.platform === "facebook" ? { omitscript: "true" } : { format: "json" }) }).toString();
      const response = await fetch(api, { signal, redirect: "error", next: { revalidate: 3600 } });
      if (!response.ok) {
        if (response.status === 404 || response.status === 410) return { unavailable: true };
        if ((link.platform === "instagram" || link.platform === "facebook") && response.status === 400) {
          const result = await response.json().catch(() => null);
          if (result?.error?.code === 24) return { unavailable: true };
        }
        return {};
      }
      const data = await response.json();
      return {
        title: clean(data.title, 140),
        description: clean(data.description, 260),
        image: secureAsset(data.thumbnail_url, url),
      };
    }
    if (link.platform !== "website") return {};
    const page = await readHtml(url, signal);
    return page ? webMetadata(page) : {};
  } catch { return {}; }
}
