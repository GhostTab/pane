import { linkUrl, youtubeVideoId } from "./pane";

export const integrations = {
  website: { name: "Website", description: "Articles, stores, and personal sites", types: "Web pages", color: "#45557b", example: "https://example.com" },
  youtube: { name: "YouTube", description: "Share videos and playlists", types: "Video, playlist, channel", color: "#d52b38", example: "https://www.youtube.com/watch?v=..." },
  spotify: { name: "Spotify", description: "Bring music and podcasts to your Pane", types: "Track, album, playlist, artist, show, episode", color: "#087a43", example: "https://open.spotify.com/track/..." },
  facebook: { name: "Facebook", description: "Share public posts or a page", types: "Post, video, profile, page", color: "#1765d4", example: "https://www.facebook.com/..." },
  instagram: { name: "Instagram", description: "Share your latest post or reel", types: "Post, reel, profile", color: "#b72d75", example: "https://www.instagram.com/reel/..." },
  tiktok: { name: "TikTok", description: "Show a video or link to your profile", types: "Video, profile", color: "#20232c", example: "https://www.tiktok.com/@name/video/..." },
  soundcloud: { name: "SoundCloud", description: "Share tracks and sets", types: "Track, playlist, profile", color: "#b84b16", example: "https://soundcloud.com/artist/track" },
  twitch: { name: "Twitch", description: "Share live streams and past broadcasts", types: "Stream, video, clip", color: "#7148c9", example: "https://www.twitch.tv/channel" },
  github: { name: "GitHub", description: "Showcase your code and projects", types: "Repository, profile", color: "#343846", example: "https://github.com/owner/repository" },
  discord: { name: "Discord", description: "Invite visitors to your community", types: "Invite, server link", color: "#5458bd", example: "https://discord.gg/..." },
} as const;

export type Integration = keyof typeof integrations;
export const displayModes = ["compact", "featured", "artwork", "embed"] as const;
export type DisplayMode = typeof displayModes[number];
export type LinkMetadata = { title?: string; description?: string; image?: string; icon?: string; detail?: string; artist?: string; unavailable?: boolean };
type Player = { src: string; minWidth: number; height: number; aspect?: string; allow?: string };
type DetectedLink = { platform: Integration; type: string; url: string; thumbnail?: string; player?: Player };

export function detectIntegration(raw: string, parent = ""): DetectedLink | null {
  const address = linkUrl(raw);
  if (!address) return null;
  const url = new URL(address);
  const host = url.hostname.toLowerCase();
  const path = url.pathname.split("/").filter(Boolean);
  const [first = "", second = "", third = ""] = path;
  const domain = (...names: string[]) => names.some((name) => host === name || host === `www.${name}` || host === `m.${name}`);
  const card = (platform: Integration, type: string): DetectedLink => ({ platform, type, url: address });
  const embed = (platform: Integration, type: string, src: string, minWidth: number, height: number, aspect?: string, allow?: string): DetectedLink =>
    ({ ...card(platform, type), player: { src, minWidth, height, aspect, allow } });

  if (domain("youtube.com", "youtu.be")) {
    const id = youtubeVideoId(address);
    const video = id === "videoseries" ? "" : id;
    const list = url.searchParams.get("list") || "";
    const playlist = /^[\w-]{10,100}$/.test(list);
    if (video || playlist) {
      const player = new URL(`https://www.youtube-nocookie.com/embed/${video || "videoseries"}`);
      if (playlist) { player.searchParams.set("listType", "playlist"); player.searchParams.set("list", list); }
      return { ...embed("youtube", playlist ? "Playlist" : "Video", player.href, 200, 200, "16 / 9", "encrypted-media; picture-in-picture"), thumbnail: video ? `https://i.ytimg.com/vi/${video}/hqdefault.jpg` : undefined };
    }
    return card("youtube", "Channel");
  }
  if (host === "open.spotify.com") {
    const [kind, id] = path[0]?.startsWith("intl-") || first === "embed" ? path.slice(1) : path;
    if (["track", "album", "playlist", "artist", "show", "episode"].includes(kind) && /^[A-Za-z0-9]{22}$/.test(id || "")) {
      return embed("spotify", kind === "show" ? "Podcast" : kind[0].toUpperCase() + kind.slice(1),
        `https://open.spotify.com/embed/${kind}/${id}`, 280, ["track", "episode"].includes(kind) ? 152 : 352, undefined, "encrypted-media; picture-in-picture");
    }
    return card("spotify", "Spotify link");
  }
  if (domain("facebook.com", "fb.watch")) {
    const video = path.includes("videos") && /^\d+$/.test(path[path.indexOf("videos") + 1] || "") || ["watch", "video.php"].includes(first) && /^\d+$/.test(url.searchParams.get("v") || "");
    const post = path.includes("posts") && /^[\w.-]+$/.test(path[path.indexOf("posts") + 1] || "") || ["permalink.php", "story.php"].includes(first) && url.searchParams.has("story_fbid");
    if (video || post) {
      const player = new URL(`https://www.facebook.com/plugins/${video ? "video" : "post"}.php`);
      player.searchParams.set("href", address);
      player.searchParams.set("show_text", "false");
      return embed("facebook", video ? "Video" : "Post", player.href, 220, video ? 200 : 410, video ? "16 / 9" : undefined);
    }
    return card("facebook", "Page or profile");
  }
  if (domain("instagram.com")) {
    if (["p", "reel", "reels"].includes(first) && /^[\w-]{5,32}$/.test(second)) {
      return embed("instagram", first === "p" ? "Post" : "Reel", `https://www.instagram.com/${first === "p" ? "p" : "reel"}/${second}/embed/`, 320, 550);
    }
    return card("instagram", "Profile");
  }
  if (domain("tiktok.com") || ["vm.tiktok.com", "vt.tiktok.com"].includes(host)) {
    const id = first.startsWith("@") && second === "video" ? third : "";
    return /^\d{15,25}$/.test(id) ? embed("tiktok", "Video", `https://www.tiktok.com/player/v1/${id}`, 260, 440, undefined, "encrypted-media; picture-in-picture") : card("tiktok", "TikTok link");
  }
  if (domain("soundcloud.com") || host === "on.soundcloud.com") {
    const playlist = second === "sets" && Boolean(third);
    if (host !== "on.soundcloud.com" && /^[\w-]+$/.test(first) && (/^[\w-]+$/.test(second) && second !== "sets" && path.length === 2 || playlist && path.length === 3)) {
      return embed("soundcloud", playlist ? "Playlist" : "Track", `https://w.soundcloud.com/player/?url=${encodeURIComponent(`https://soundcloud.com/${path.join("/")}`)}&auto_play=false`, 200, playlist ? 310 : 166);
    }
    return card("soundcloud", "SoundCloud link");
  }
  if (domain("twitch.tv") || host === "clips.twitch.tv") {
    const clip = host === "clips.twitch.tv" ? first : second === "clip" ? third : "";
    const video = first === "videos" && /^\d+$/.test(second) ? second : "";
    const channel = path.length === 1 && /^[A-Za-z0-9_]{3,25}$/.test(first) && !["directory", "downloads", "settings", "inventory", "videos", "subscriptions", "wallet", "drops", "search"].includes(first) ? first : "";
    const type = clip ? "Clip" : video ? "Video" : channel ? "Stream" : "Twitch link";
    if (!/^[a-z\d.-]+$/i.test(parent) || !(clip || video || channel) || clip && !/^[\w-]+$/.test(clip)) return card("twitch", type);
    const params = new URLSearchParams({ parent, autoplay: "false", ...(clip ? { clip } : video ? { video: `v${video}` } : { channel }) });
    return embed("twitch", type, `https://${clip ? "clips.twitch.tv/embed" : "player.twitch.tv/"}?${params}`, 400, 300, "16 / 9");
  }
  if (domain("github.com")) return card("github", second ? "Repository" : "Profile");
  if (domain("discord.com", "discord.gg")) return card("discord", "Invite");
  return card("website", "Web page");
}
