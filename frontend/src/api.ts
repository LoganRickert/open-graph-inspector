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

function safeHost(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

function withImageDims(
  data: InspectResult,
  base: Omit<PreviewData, "imageWidth" | "imageHeight">,
): PreviewData {
  const probe = data.images?.og;
  const fromProbeW = probe?.width ?? null;
  const fromProbeH = probe?.height ?? null;
  const declaredW = data.og["image:width"] ? Number(data.og["image:width"]) : NaN;
  const declaredH = data.og["image:height"] ? Number(data.og["image:height"]) : NaN;

  return {
    ...base,
    imageWidth:
      fromProbeW ?? (Number.isFinite(declaredW) && declaredW > 0 ? declaredW : null),
    imageHeight:
      fromProbeH ?? (Number.isFinite(declaredH) && declaredH > 0 ? declaredH : null),
  };
}

export function toFacebookPreview(data: InspectResult): PreviewData {
  const domain =
    data.resolved.domain ||
    safeHost(data.og.url) ||
    safeHost(data.final_url) ||
    "";
  return withImageDims(data, {
    title: pick(data.og.title, data.html.title, data.resolved.title) || "Untitled",
    description: pick(data.og.description, data.html.description, data.resolved.description),
    image: data.og.image || data.resolved.image,
    url: pick(data.og.url, data.resolved.url, data.final_url),
    domain,
    siteName: data.og.site_name,
    twitterCard: null,
  });
}

/** Messenger uses the same OG tags as Facebook, but a chat-bubble layout. */
export function toMessengerPreview(data: InspectResult): PreviewData {
  return toFacebookPreview(data);
}

export function toXPreview(data: InspectResult): PreviewData {
  const domain =
    data.resolved.domain ||
    safeHost(data.twitter.image ? data.final_url : data.og.url) ||
    safeHost(data.final_url) ||
    "";
  return withImageDims(data, {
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
  });
}

export function toLinkedInPreview(data: InspectResult): PreviewData {
  const domain = data.resolved.domain || safeHost(data.final_url) || "";
  return withImageDims(data, {
    title: pick(data.og.title, data.html.title) || "Untitled",
    description: pick(data.og.description, data.html.description),
    image: data.og.image,
    url: pick(data.og.url, data.final_url),
    domain,
    siteName: data.og.site_name,
    twitterCard: null,
  });
}

export function toWhatsAppPreview(data: InspectResult): PreviewData {
  return toFacebookPreview(data);
}

export function toDiscordPreview(data: InspectResult): PreviewData {
  const domain = data.resolved.domain || safeHost(data.final_url) || "";
  return withImageDims(data, {
    title: pick(data.og.title, data.html.title) || "Untitled",
    description: pick(data.og.description, data.html.description),
    image: data.og.image,
    url: pick(data.og.url, data.final_url),
    domain,
    siteName: data.og.site_name,
    twitterCard: null,
  });
}

/** Meta treats images under 600x315 as compact thumbnails in Messenger/Facebook. */
export function isCompactMetaImage(data: PreviewData): boolean {
  if (!data.image) return false;
  if (data.imageWidth == null || data.imageHeight == null) return false;
  return data.imageWidth < 600 || data.imageHeight < 315;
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
