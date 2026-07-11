import type { InspectErrorBody, InspectResult, PreviewData } from "./types";

export async function inspectUrl(url: string): Promise<InspectResult> {
  const response = await fetch("/api/inspect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });

  const body = (await response.json()) as InspectResult | InspectErrorBody;

  if (!response.ok) {
    const err = body as InspectErrorBody;
    throw new Error(err.error || `Request failed (${response.status})`);
  }

  return body as InspectResult;
}

function pick(...values: Array<string | null | undefined>): string {
  for (const v of values) {
    if (v && v.trim()) return v.trim();
  }
  return "";
}

export function toFacebookPreview(data: InspectResult): PreviewData {
  const domain =
    data.resolved.domain ||
    safeHost(data.og.url) ||
    safeHost(data.final_url) ||
    "";
  return {
    title: pick(data.og.title, data.html.title, data.resolved.title) || "Untitled",
    description: pick(data.og.description, data.html.description, data.resolved.description),
    image: data.og.image || data.resolved.image,
    url: pick(data.og.url, data.resolved.url, data.final_url),
    domain,
    siteName: data.og.site_name,
    twitterCard: null,
  };
}

export function toXPreview(data: InspectResult): PreviewData {
  const domain =
    data.resolved.domain ||
    safeHost(data.twitter.image ? data.final_url : data.og.url) ||
    safeHost(data.final_url) ||
    "";
  return {
    title:
      pick(data.twitter.title, data.og.title, data.html.title, data.resolved.title) ||
      "Untitled",
    description: pick(
      data.twitter.description,
      data.og.description,
      data.html.description,
      data.resolved.description,
    ),
    image: data.twitter.image || data.og.image || data.resolved.image,
    url: pick(data.og.url, data.resolved.url, data.final_url),
    domain,
    siteName: data.og.site_name,
    twitterCard: data.twitter.card,
  };
}

export function toLinkedInPreview(data: InspectResult): PreviewData {
  const domain = data.resolved.domain || safeHost(data.final_url) || "";
  return {
    title: pick(data.og.title, data.html.title) || "Untitled",
    description: pick(data.og.description, data.html.description),
    image: data.og.image,
    url: pick(data.og.url, data.final_url),
    domain,
    siteName: data.og.site_name,
    twitterCard: null,
  };
}

export function toWhatsAppPreview(data: InspectResult): PreviewData {
  return toFacebookPreview(data);
}

export function toDiscordPreview(data: InspectResult): PreviewData {
  const domain = data.resolved.domain || safeHost(data.final_url) || "";
  return {
    title: pick(data.og.title, data.html.title) || "Untitled",
    description: pick(data.og.description, data.html.description),
    image: data.og.image,
    url: pick(data.og.url, data.final_url),
    domain,
    siteName: data.og.site_name,
    twitterCard: null,
  };
}

function safeHost(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export function tagsToMetaHtml(data: InspectResult): string {
  const lines: string[] = [];
  for (const tag of data.raw_tags) {
    if (tag.attr === "property" || tag.attr === "name") {
      const attr = tag.attr;
      const escaped = escapeAttr(tag.content);
      lines.push(`<meta ${attr}="${escapeAttr(tag.key)}" content="${escaped}" />`);
    }
  }
  return lines.join("\n");
}

function escapeAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
