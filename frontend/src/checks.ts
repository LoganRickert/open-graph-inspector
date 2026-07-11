import type { InspectResult } from "./types";

export type CheckSeverity = "error" | "warning" | "success";

export type MetaCheck = {
  id: string;
  severity: CheckSeverity;
  title: string;
  tag: string;
  /** Raw tag data shown in the code box. Null when the tag is absent. */
  value: string | null;
  /** Feedback / guidance shown below the code box. */
  detail: string;
};

function charLabel(n: number): string {
  return n === 1 ? "1 character" : `${n} characters`;
}

function formatBytes(bytes: number | null): string {
  if (bytes == null || !Number.isFinite(bytes)) return "unknown size";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function shortType(contentType: string | null): string {
  if (!contentType) return "unknown type";
  const base = contentType.split(";")[0]?.trim() || contentType;
  return base;
}

function isNearIdealSize(width: number | null, height: number | null): boolean {
  if (!width || !height) return false;
  const ratio = width / height;
  const ideal = 1200 / 630;
  const nearRatio = Math.abs(ratio - ideal) < 0.08;
  const nearDims =
    (width >= 1100 && width <= 1300 && height >= 580 && height <= 680) ||
    (width === 1200 && height === 630) ||
    (width === 1200 && height === 627);
  return nearRatio && (nearDims || (width >= 600 && height >= 315));
}

export function buildMetaChecks(data: InspectResult): MetaCheck[] {
  const checks: MetaCheck[] = [];
  const pageTitle = data.html.title?.trim() || "";
  const ogTitle = data.og.title?.trim() || "";
  const ogDescription = data.og.description?.trim() || "";
  const metaDescription = data.html.description?.trim() || "";
  const siteName = data.og.site_name?.trim() || "";
  const ogImage = data.og.image;
  const ogProbe = data.images?.og ?? null;
  const twitterCard = data.twitter.card?.trim() || "";
  const twitterTitle = data.twitter.title?.trim() || "";
  const twitterDescription = data.twitter.description?.trim() || "";
  const twitterImage = data.twitter.image;
  const twitterProbe = data.images?.twitter ?? null;

  // Page title
  if (!pageTitle) {
    checks.push({
      id: "page-title-missing",
      severity: "warning",
      title: "Page title is missing",
      tag: "title",
      value: null,
      detail: "Browsers and search engines use the HTML title tag as a fallback.",
    });
  } else if (pageTitle.length < 30) {
    checks.push({
      id: "page-title-short",
      severity: "warning",
      title: "Page title is short",
      tag: "title",
      value: pageTitle,
      detail: `${charLabel(pageTitle.length)}. Aim for 50-60 characters to use the SERP space well.`,
    });
  } else if (pageTitle.length > 60) {
    checks.push({
      id: "page-title-long",
      severity: "warning",
      title: "Page title is long",
      tag: "title",
      value: pageTitle,
      detail: `${charLabel(pageTitle.length)}. Titles over 60 characters may truncate in search results.`,
    });
  } else {
    checks.push({
      id: "page-title-ok",
      severity: "success",
      title: "Page title looks good",
      tag: "title",
      value: pageTitle,
      detail: `${charLabel(pageTitle.length)}. Within the 50-60 character target.`,
    });
  }

  // Site name
  if (!siteName) {
    checks.push({
      id: "site-name-missing",
      severity: "warning",
      title: "Site name is missing",
      tag: "og:site_name",
      value: null,
      detail: "Discord shows this above the title. Without it the card looks anonymous.",
    });
  } else {
    checks.push({
      id: "site-name-ok",
      severity: "success",
      title: "Site name is present",
      tag: "og:site_name",
      value: siteName,
      detail: "Shown as the site label on Discord embeds.",
    });
  }

  // og:title
  if (!ogTitle) {
    checks.push({
      id: "og-title-missing",
      severity: "error",
      title: "Title is missing",
      tag: "og:title",
      value: null,
      detail: "Most platforms need og:title for a useful preview card.",
    });
  } else {
    checks.push({
      id: "og-title-present",
      severity: "success",
      title: "Title is present",
      tag: "og:title",
      value: ogTitle,
      detail: `${charLabel(ogTitle.length)}.`,
    });

    if (ogTitle.length <= 60) {
      checks.push({
        id: "og-title-length",
        severity: "success",
        title: "Title length",
        tag: "og:title",
        value: ogTitle,
        detail: `${charLabel(ogTitle.length)}. Within the 60-character target.`,
      });
    } else {
      checks.push({
        id: "og-title-length",
        severity: "warning",
        title: "Title may truncate",
        tag: "og:title",
        value: ogTitle,
        detail: `${charLabel(ogTitle.length)}. Keep og:title around 60 characters or less.`,
      });
    }
  }

  // og:description
  if (!ogDescription) {
    checks.push({
      id: "og-description-missing",
      severity: "warning",
      title: "Description is missing",
      tag: "og:description",
      value: null,
      detail: "Recommended for Facebook, Discord, WhatsApp, and other unfurlers.",
    });
  } else {
    const len = ogDescription.length;
    if (len >= 55 && len <= 200) {
      checks.push({
        id: "og-description-ok",
        severity: "success",
        title: "Description is present",
        tag: "og:description",
        value: ogDescription,
        detail: `${charLabel(len)}. Within the recommended range.`,
      });
    } else if (len < 55) {
      checks.push({
        id: "og-description-short",
        severity: "warning",
        title: "Description is short",
        tag: "og:description",
        value: ogDescription,
        detail: `${charLabel(len)}. Aim for roughly 55-200 characters.`,
      });
    } else {
      checks.push({
        id: "og-description-long",
        severity: "warning",
        title: "Description is long",
        tag: "og:description",
        value: ogDescription,
        detail: `${charLabel(len)}. Longer text may truncate on some platforms.`,
      });
    }
  }

  // meta description
  if (!metaDescription) {
    checks.push({
      id: "meta-description-missing",
      severity: "warning",
      title: "Meta description is missing",
      tag: "description",
      value: null,
      detail: "Search engines often use this when no richer snippet is available.",
    });
  } else {
    const len = metaDescription.length;
    if (len >= 70 && len <= 160) {
      checks.push({
        id: "meta-description-ok",
        severity: "success",
        title: "Meta description is present",
        tag: "description",
        value: metaDescription,
        detail: `${charLabel(len)}. Within the recommended range for search results.`,
      });
    } else if (len < 70) {
      checks.push({
        id: "meta-description-short",
        severity: "warning",
        title: "Meta description is short",
        tag: "description",
        value: metaDescription,
        detail: `${charLabel(len)}. Aim for roughly 70-160 characters for SERPs.`,
      });
    } else {
      checks.push({
        id: "meta-description-long",
        severity: "warning",
        title: "Meta description is long",
        tag: "description",
        value: metaDescription,
        detail: `${charLabel(len)}. Search results often truncate past ~160 characters.`,
      });
    }
  }

  // og:image
  if (!ogImage) {
    checks.push({
      id: "og-image-missing",
      severity: "error",
      title: "Image is missing",
      tag: "og:image",
      value: null,
      detail: "Without og:image, most platforms show a weak or empty preview.",
    });
  } else if (!ogProbe) {
    checks.push({
      id: "og-image-unprobed",
      severity: "warning",
      title: "Image was not checked",
      tag: "og:image",
      value: ogImage,
      detail: "The image URL is set, but it could not be probed.",
    });
  } else if (!ogProbe.ok) {
    checks.push({
      id: "og-image-fail",
      severity: "error",
      title: "Image failed to load",
      tag: "og:image",
      value: ogImage,
      detail: ogProbe.error || "Could not fetch og:image.",
    });
  } else {
    checks.push({
      id: "og-image-ok",
      severity: "success",
      title: "Image loads cleanly",
      tag: "og:image",
      value: `${formatBytes(ogProbe.bytes)} ${shortType(ogProbe.content_type)}\n${ogImage}`,
      detail: "Image URL is reachable and returned a valid response.",
    });

    const width = ogProbe.width;
    const height = ogProbe.height;
    if (width && height) {
      if (isNearIdealSize(width, height) || (width === 1200 && (height === 630 || height === 627))) {
        checks.push({
          id: "og-image-dims",
          severity: "success",
          title: "Image dimensions are perfect",
          tag: "og:image",
          value: `${width}×${height}`,
          detail: "Matches what every major platform expects.",
        });
      } else if (width < 600 || height < 315) {
        checks.push({
          id: "og-image-dims",
          severity: "warning",
          title: "Image is undersized",
          tag: "og:image",
          value: `${width}×${height}`,
          detail: "Aim for at least 600×315, ideally 1200×630.",
        });
      } else {
        checks.push({
          id: "og-image-dims",
          severity: "warning",
          title: "Image dimensions are non-standard",
          tag: "og:image",
          value: `${width}×${height}`,
          detail: "1200×630 (1.91:1) is the safest default.",
        });
      }
    } else {
      checks.push({
        id: "og-image-dims-unknown",
        severity: "warning",
        title: "Image dimensions unknown",
        tag: "og:image:width / og:image:height",
        value: null,
        detail: "Declare width and height so platforms can reserve layout before the image loads.",
      });
    }
  }

  // twitter:card
  if (!twitterCard) {
    checks.push({
      id: "twitter-card-missing",
      severity: "warning",
      title: "X card type is missing",
      tag: "twitter:card",
      value: null,
      detail: "Without twitter:card, X may not show a large image preview.",
    });
  } else if (twitterCard === "summary_large_image") {
    checks.push({
      id: "twitter-card-large",
      severity: "success",
      title: "X card uses a large image",
      tag: "twitter:card",
      value: twitterCard,
      detail: "summary_large_image is set, so X can render the image at full card width.",
    });
  } else if (twitterCard === "summary") {
    checks.push({
      id: "twitter-card-summary",
      severity: "warning",
      title: "X card uses a small thumbnail",
      tag: "twitter:card",
      value: twitterCard,
      detail: "summary shows a compact card. Use summary_large_image for a full-width image.",
    });
  } else {
    checks.push({
      id: "twitter-card-other",
      severity: "success",
      title: "X card type is set",
      tag: "twitter:card",
      value: twitterCard,
      detail: "Card type is declared for X.",
    });
  }

  // twitter:title
  if (!twitterTitle) {
    checks.push({
      id: "twitter-title-missing",
      severity: "warning",
      title: "X title is missing",
      tag: "twitter:title",
      value: null,
      detail: "twitter:title is not strictly necessary. X falls back to og:title.",
    });
  } else {
    checks.push({
      id: "twitter-title-ok",
      severity: "success",
      title: "X title is present",
      tag: "twitter:title",
      value: twitterTitle,
      detail: `${charLabel(twitterTitle.length)}.`,
    });
  }

  // twitter:description
  if (!twitterDescription) {
    checks.push({
      id: "twitter-description-missing",
      severity: "warning",
      title: "X description is missing",
      tag: "twitter:description",
      value: null,
      detail: "twitter:description is not strictly necessary. X falls back to og:description.",
    });
  } else {
    checks.push({
      id: "twitter-description-ok",
      severity: "success",
      title: "X description is present",
      tag: "twitter:description",
      value: twitterDescription,
      detail: `${charLabel(twitterDescription.length)}.`,
    });
  }

  // twitter:image
  if (!twitterImage) {
    checks.push({
      id: "twitter-image-missing",
      severity: "warning",
      title: "X image is missing",
      tag: "twitter:image",
      value: null,
      detail: "X can fall back to og:image when twitter:image is absent.",
    });
  } else if (twitterProbe && !twitterProbe.ok) {
    checks.push({
      id: "twitter-image-fail",
      severity: "error",
      title: "X image failed to load",
      tag: "twitter:image",
      value: twitterImage,
      detail: twitterProbe.error || "Could not fetch twitter:image.",
    });
  } else {
    checks.push({
      id: "twitter-image-ok",
      severity: "success",
      title: "X image is present",
      tag: "twitter:image",
      value: twitterImage,
      detail: "twitter:image is set and can be used for the X preview.",
    });
  }

  return checks;
}

export function summarizeChecks(checks: MetaCheck[]): {
  errors: number;
  warnings: number;
  success: number;
} {
  return checks.reduce(
    (acc, check) => {
      if (check.severity === "success") acc.success += 1;
      else if (check.severity === "error") acc.errors += 1;
      else acc.warnings += 1;
      return acc;
    },
    { errors: 0, warnings: 0, success: 0 },
  );
}
