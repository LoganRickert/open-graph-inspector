import * as cheerio from "cheerio";
import type { InspectResult, RawTag } from "./types.js";

function absUrl(value: string | null | undefined, base: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    return new URL(trimmed, base).href;
  } catch {
    return trimmed;
  }
}

function firstNonEmpty(...values: Array<string | null | undefined>): string | null {
  for (const v of values) {
    if (v && v.trim()) return v.trim();
  }
  return null;
}

function hostnameOf(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

function isLocalHost(hostname: string | null): boolean {
  if (!hostname) return false;
  const h = hostname.toLowerCase();
  return (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "::1" ||
    h === "0.0.0.0" ||
    h.endsWith(".local") ||
    h === "host.docker.internal"
  );
}

export function parseHtml(inputUrl: string, finalUrl: string, statusCode: number, html: string): InspectResult {
  const $ = cheerio.load(html);
  const raw_tags: RawTag[] = [];
  const ogMap: Record<string, string> = {};
  const twitterMap: Record<string, string> = {};

  $("meta").each((_, el) => {
    const property = $(el).attr("property");
    const name = $(el).attr("name");
    const content = $(el).attr("content") ?? "";

    if (property) {
      raw_tags.push({ attr: "property", key: property, content });
      if (property.startsWith("og:") && !(property in ogMap)) {
        ogMap[property] = content;
      }
      if (property.startsWith("twitter:") && !(property in twitterMap)) {
        twitterMap[property] = content;
      }
    } else if (name) {
      raw_tags.push({ attr: "name", key: name, content });
      if (name.startsWith("twitter:") && !(name in twitterMap)) {
        twitterMap[name] = content;
      }
    }
  });

  const titleTag = $("title").first().text().trim() || null;
  const metaDescription =
    $('meta[name="description"]').attr("content")?.trim() ||
    $('meta[name="Description"]').attr("content")?.trim() ||
    null;
  const canonical =
    absUrl($('link[rel="canonical"]').attr("href"), finalUrl) ||
    absUrl($('link[rel="Canonical"]').attr("href"), finalUrl);

  const faviconHref =
    $('link[rel="icon"]').attr("href") ||
    $('link[rel="shortcut icon"]').attr("href") ||
    $('link[rel="apple-touch-icon"]').attr("href") ||
    null;
  const favicon = absUrl(faviconHref, finalUrl);

  $("link[rel]").each((_, el) => {
    const rel = $(el).attr("rel") ?? "";
    const href = $(el).attr("href") ?? "";
    if (rel && href) {
      raw_tags.push({ attr: "rel", key: rel, content: href });
    }
  });

  const ogImageRaw = ogMap["og:image"] ?? ogMap["og:image:url"] ?? null;
  const ogImageSecure = ogMap["og:image:secure_url"] ?? null;
  const twitterImageRaw = twitterMap["twitter:image"] ?? twitterMap["twitter:image:src"] ?? null;

  const ogImage = absUrl(ogImageSecure || ogImageRaw, finalUrl);
  const twitterImage = absUrl(twitterImageRaw, finalUrl);

  const og = {
    title: ogMap["og:title"] ?? null,
    description: ogMap["og:description"] ?? null,
    image: ogImage,
    url: absUrl(ogMap["og:url"], finalUrl),
    site_name: ogMap["og:site_name"] ?? null,
    type: ogMap["og:type"] ?? null,
    locale: ogMap["og:locale"] ?? null,
    "image:width": ogMap["og:image:width"] ?? null,
    "image:height": ogMap["og:image:height"] ?? null,
    "image:alt": ogMap["og:image:alt"] ?? null,
    "image:type": ogMap["og:image:type"] ?? null,
  };

  const twitter = {
    card: twitterMap["twitter:card"] ?? null,
    title: twitterMap["twitter:title"] ?? null,
    description: twitterMap["twitter:description"] ?? null,
    image: twitterImage,
    site: twitterMap["twitter:site"] ?? null,
    creator: twitterMap["twitter:creator"] ?? null,
    "image:alt": twitterMap["twitter:image:alt"] ?? null,
  };

  const resolvedUrl = firstNonEmpty(og.url, canonical, finalUrl);
  const resolved = {
    title: firstNonEmpty(twitter.title, og.title, titleTag),
    description: firstNonEmpty(twitter.description, og.description, metaDescription),
    image: firstNonEmpty(twitter.image, og.image),
    url: resolvedUrl,
    site_name: og.site_name,
    domain: hostnameOf(resolvedUrl) ?? hostnameOf(finalUrl),
  };

  const warnings: string[] = [];

  if (!og.title) warnings.push("Missing og:title");
  if (!og.image) warnings.push("Missing og:image");
  if (!og.url) warnings.push("Missing og:url");
  if (!og.description) warnings.push("Missing og:description (recommended)");
  if (!og.type) warnings.push("Missing og:type (recommended)");

  if (!twitter.card) {
    warnings.push("Missing twitter:card; X may not show a large card");
  }

  if (!og.image && twitter.image) {
    warnings.push("Discord ignores twitter:image; set og:image for Discord embeds");
  }

  const imageForCheck = og.image || twitter.image;
  if (imageForCheck) {
    try {
      const imgUrl = new URL(imageForCheck);
      const local = isLocalHost(imgUrl.hostname);
      if (imgUrl.protocol === "http:" && !local) {
        warnings.push("Image URL uses http instead of https; many platforms drop non-HTTPS images");
      }
    } catch {
      warnings.push("Image URL could not be parsed");
    }
  }

  if (ogImageRaw && !ogImageRaw.startsWith("http://") && !ogImageRaw.startsWith("https://") && !og.image) {
    warnings.push("og:image is relative and could not be resolved");
  }

  return {
    input_url: inputUrl,
    final_url: finalUrl,
    status_code: statusCode,
    og,
    twitter,
    html: {
      title: titleTag,
      description: metaDescription,
      canonical,
      favicon,
    },
    resolved,
    images: {
      og: null,
      twitter: null,
    },
    warnings,
    raw_tags,
  };
}
