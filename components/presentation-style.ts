import type { CSSProperties } from "react";
import { fontStack, type CardStyle, type Typography } from "@/lib/presentation";
import { linkUrl } from "@/lib/pane";

export function typeStyle(spec?: Typography): CSSProperties {
  return {
    fontFamily: spec?.family ? fontStack(spec.family) : undefined, fontSize: spec?.size,
    fontWeight: spec?.weight, letterSpacing: spec?.tracking === undefined ? undefined : `${spec.tracking}px`,
    lineHeight: spec?.leading, color: spec?.color,
  };
}

export function typographyVars(prefix: string, spec?: Typography) {
  return {
    [`--${prefix}-font`]: spec?.family ? fontStack(spec.family) : undefined,
    [`--${prefix}-weight`]: spec?.weight,
    [`--${prefix}-size`]: spec?.size === undefined ? undefined : `${spec.size}px`,
    [`--${prefix}-tracking`]: spec?.tracking === undefined ? undefined : `${spec.tracking}px`,
    [`--${prefix}-leading`]: spec?.leading,
    [`--${prefix}-ink`]: spec?.color,
  };
}

export function cardProps(card?: CardStyle, hasMedia = false) {
  const media = hasMedia ? card?.presentation ?? "full bleed" : undefined;
  const image = card?.backgroundImage && linkUrl(card.backgroundImage);
  const style = {
    ...typographyVars("card", card?.text),
    "--card-radius": card?.radius === undefined ? undefined : `${card.radius}px`,
    "--card-padding": card?.padding === undefined ? undefined : `${card.padding}px`,
    "--card-opacity": card?.opacity === undefined ? undefined : card.opacity / 100,
    "--card-tint": card?.tint,
    "--card-end": card?.endColor,
    "--card-color": card?.color,
    "--card-tint-opacity": card?.tintOpacity === undefined ? undefined : `${card.tintOpacity}%`,
    "--card-border-opacity": card?.borderOpacity === undefined ? undefined : `${card.borderOpacity}%`,
    "--card-blur": card?.blur === undefined ? undefined : `${card.blur}px`,
    "--card-shadow": card?.shadow === undefined ? undefined : card.shadow / 100,
    "--card-bg-image": image ? `url(${JSON.stringify(image)})` : undefined,
    "--card-align": card?.align,
    "--media-position": `${card?.focalX ?? 50}% ${card?.focalY ?? 50}%`,
    "--media-fit": card?.fit,
    "--media-ratio": card?.ratio && card.ratio !== "auto" ? card.ratio.replace(":", " / ") : undefined,
    "--media-overlay": card?.overlay === undefined ? undefined : card.overlay / 100,
    "--media-placement": card?.placement,
    "--card-icon-size": card?.iconSize === undefined ? undefined : `${card.iconSize}px`,
  } as CSSProperties;
  return {
    style,
    "data-surface": card?.surface,
    "data-media": media,
    "data-card-size": card?.size,
    "data-card-radius": card?.radius !== undefined ? "custom" : undefined,
    "data-card-border": card?.borderOpacity !== undefined ? "custom" : undefined,
    "data-card-shadow": card?.shadow !== undefined ? "custom" : undefined,
    "data-card-icon": card?.iconStyle,
    "data-card-icon-position": card?.iconPosition,
    "data-caption-placement": card?.placement,
  };
}
