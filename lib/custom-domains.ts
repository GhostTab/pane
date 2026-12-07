import { isSlug } from "./pane";

function configuredDomains(): [string, string][] {
  try {
    const domains: unknown = JSON.parse(process.env.PANE_CUSTOM_DOMAINS ?? "{}");
    if (!domains || typeof domains !== "object" || Array.isArray(domains)) return [];
    return Object.entries(domains).flatMap(([host, slug]): [string, string][] =>
      /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host) && typeof slug === "string" && isSlug(slug)
        ? [[host, slug]] : []);
  } catch {
    return [];
  }
}

export function slugForDomain(host: string) {
  return configuredDomains().find(([domain]) => domain === host.toLowerCase())?.[1];
}

export function domainForSlug(slug: string) {
  const host = configuredDomains().find(([, mappedSlug]) => mappedSlug === slug)?.[0];
  return host ? `https://${host}` : "";
}
