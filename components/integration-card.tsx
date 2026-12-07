"use client";

import { useEffect, useRef, useState } from "react";
import { detectIntegration, integrations, type LinkMetadata } from "@/lib/integrations";
import type { PaneItem } from "@/lib/pane";
import { IntegrationBadge } from "./integration-icon";

export function IntegrationCard({ item, onEdit }: { item: PaneItem; onEdit?: () => void }) {
  const element = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, host: "" });
  const [failed, setFailed] = useState("");
  const [failedImage, setFailedImage] = useState("");
  const [failedIcon, setFailedIcon] = useState("");
  const [spotifyDetails, setSpotifyDetails] = useState<{ url: string; data: LinkMetadata } | null>(null);

  const detected = detectIntegration(item.url, dimensions.host);
  const platform = detected?.platform ?? "website";
  const spotify = platform === "spotify";
  const mode = item.display ?? (detected?.thumbnail ? "featured" : "compact");
  const spotifyUrl = spotify && detected?.player && mode !== "embed" && !item.metadata?.image
    ? detected.player.src.replace("/embed/", "/") : "";

  useEffect(() => {
    const target = element.current;
    if (!target || mode !== "embed") return;
    const update = () => setDimensions({ width: target.clientWidth, host: window.location.hostname });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(target);
    if (!observer) window.addEventListener("resize", update);
    update();
    return () => {
      observer?.disconnect();
      if (!observer) window.removeEventListener("resize", update);
    };
  }, [mode]);

  useEffect(() => {
    if (!spotifyUrl) return;
    const controller = new AbortController();
    const endpoint = `/api/pane/link-preview?url=${encodeURIComponent(spotifyUrl)}`;
    void fetch(endpoint, { signal: controller.signal }).then(async (response) => {
      if (response.ok && !controller.signal.aborted) {
        const data = await response.json() as LinkMetadata;
        if (!controller.signal.aborted) setSpotifyDetails({ url: spotifyUrl, data });
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [spotifyUrl]);

  const brand = integrations[platform];
  const domain = detected ? new URL(detected.url).hostname.replace(/^www\./, "") : "";
  const live = spotifyUrl && spotifyDetails?.url === spotifyUrl ? spotifyDetails.data : undefined;
  const title = item.title.trim() || live?.title || item.metadata?.title || domain || "New link";
  const photo = live?.image || item.metadata?.image || detected?.thumbnail;
  const artwork = photo && failedImage !== photo ? photo : "";
  const player = detected?.player;
  const playerUrl = player ? new URL(player.src) : null;
  if (playerUrl && platform === "youtube" && item.startAt) playerUrl.searchParams.set("start", String(item.startAt));
  if (playerUrl && platform === "soundcloud" && item.artwork === false) playerUrl.searchParams.set("show_artwork", "false");
  const src = playerUrl?.href ?? "";
  const canEmbed = mode === "embed" && player && dimensions.width >= player.minWidth && !item.metadata?.unavailable && failed !== src;
  const measuring = mode === "embed" && dimensions.width === 0 && !item.metadata?.unavailable && Boolean(detected);

  const cardMode = mode === "featured" ? "featured" : mode === "artwork" && spotify && artwork ? "artwork" : "compact";
  const cover = artwork && (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={spotify ? "integration-spotify-art" : "integration-cover"} src={artwork} alt="" draggable={false}
      loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedImage(artwork)}/>
  );
  const badge = item.metadata?.icon && !spotify && failedIcon !== item.metadata.icon ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="integration-site-icon" src={item.metadata.icon} alt="" draggable={false} loading="lazy" referrerPolicy="no-referrer"
      onError={() => setFailedIcon(item.metadata?.icon ?? "")}/>
  ) : <IntegrationBadge platform={platform}/>;
  const card = <>
    {cardMode !== "compact" && cover}
    <span className="integration-card-line">
      {spotify && cardMode === "compact" && cover ? cover : badge}
      <strong className="integration-card-copy">{title}</strong>
      {spotify && cardMode === "compact" && cover && <span className="integration-card-attribution"><IntegrationBadge platform="spotify"/></span>}
    </span>
  </>;

  return <div ref={element} className="integration-preview" data-display={mode} data-card-mode={cardMode} data-provider={platform} data-card-rounding={item.rounding}>
    {canEmbed ? <iframe key={src} className="integration-player" title={`${brand.name} ${detected?.type ?? "player"}: ${title}`}
      src={src} loading="lazy" height={player.aspect ? undefined : player.height} style={{ minHeight: player.height, aspectRatio: player.aspect }}
      allow={player.allow} allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onError={() => setFailed(src)}/>
      : measuring ? null
      : onEdit ? <button type="button" className="integration-card profile-block profile-edit-target" onClick={onEdit}>{card}</button>
      : detected ? <a className="integration-card profile-block" draggable={false} href={detected.url} target="_blank" rel="noopener noreferrer nofollow">{card}</a>
      : <div className="integration-card profile-block">{card}</div>}
  </div>;
}
