import { integrations, type Integration } from "@/lib/integrations";
import { Icon } from "./ui";

export function IntegrationIcon({ platform, size = 19 }: { platform: Integration; size?: number }) {
  if (platform === "website") return <Icon name="globe" size={size}/>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img draggable={false} className="platform-icon" src={`/icons/${platform}.svg`} alt="" width={size} height={size}/>;
}

export function IntegrationBadge({ platform }: { platform: Integration }) {
  return <span className="integration-badge" style={{ backgroundColor: integrations[platform].color }}><IntegrationIcon platform={platform}/></span>;
}
