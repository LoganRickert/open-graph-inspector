import { imageSize } from "image-size";
import { rewriteLocalhostHref } from "./dockerHost.js";
import type { ImageProbe } from "./types.js";

const PROBE_TIMEOUT_MS = 8_000;
const MAX_PROBE_BYTES = 256 * 1024;

const USER_AGENT =
  "Mozilla/5.0 (compatible; OpenGraphInspector/1.0;) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function parseSvgSize(text: string): { width: number; height: number } | null {
  const viewBox = text.match(
    /viewBox\s*=\s*["']?\s*([0-9.+-eE]+)\s+([0-9.+-eE]+)\s+([0-9.+-eE]+)\s+([0-9.+-eE]+)/i,
  );
  if (viewBox) {
    const w = Number(viewBox[3]);
    const h = Number(viewBox[4]);
    if (w > 0 && h > 0) return { width: Math.round(w), height: Math.round(h) };
  }
  const widthMatch = text.match(/\bwidth\s*=\s*["']?([0-9.]+)/i);
  const heightMatch = text.match(/\bheight\s*=\s*["']?([0-9.]+)/i);
  if (widthMatch && heightMatch) {
    const width = Number(widthMatch[1]);
    const height = Number(heightMatch[1]);
    if (width > 0 && height > 0) return { width: Math.round(width), height: Math.round(height) };
  }
  return null;
}

async function readLimitedBuffer(response: Response): Promise<Uint8Array> {
  const reader = response.body?.getReader();
  if (!reader) return new Uint8Array();

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const nextTotal = total + value.byteLength;
    if (nextTotal > MAX_PROBE_BYTES) {
      const keep = MAX_PROBE_BYTES - total;
      if (keep > 0) chunks.push(value.subarray(0, keep));
      total = MAX_PROBE_BYTES;
      reader.cancel().catch(() => undefined);
      break;
    }
    chunks.push(value);
    total = nextTotal;
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

export async function probeImage(
  url: string,
  declaredWidth?: string | null,
  declaredHeight?: string | null,
): Promise<ImageProbe> {
  const declaredW = declaredWidth ? Number(declaredWidth) : NaN;
  const declaredH = declaredHeight ? Number(declaredHeight) : NaN;
  const fallbackWidth = Number.isFinite(declaredW) && declaredW > 0 ? declaredW : null;
  const fallbackHeight = Number.isFinite(declaredH) && declaredH > 0 ? declaredH : null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

  try {
    const fetchUrl = rewriteLocalhostHref(url);
    const response = await fetch(fetchUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "image/*,*/*;q=0.8",
      },
    });

    if (!response.ok) {
      return {
        url,
        ok: false,
        content_type: response.headers.get("content-type"),
        bytes: null,
        width: fallbackWidth,
        height: fallbackHeight,
        error: `HTTP ${response.status}`,
      };
    }

    const contentType = response.headers.get("content-type");
    const contentLengthHeader = response.headers.get("content-length");
    const headerBytes = contentLengthHeader ? Number(contentLengthHeader) : null;

    const buffer = await readLimitedBuffer(response);
    const bytes =
      headerBytes && Number.isFinite(headerBytes)
        ? headerBytes
        : buffer.byteLength > 0
          ? buffer.byteLength
          : null;

    let width = fallbackWidth;
    let height = fallbackHeight;

    try {
      const dim = imageSize(Buffer.from(buffer));
      if (dim.width && dim.height) {
        width = dim.width;
        height = dim.height;
      }
    } catch {
      if (contentType?.includes("svg") || url.toLowerCase().includes(".svg")) {
        const svgSize = parseSvgSize(new TextDecoder("utf-8", { fatal: false }).decode(buffer));
        if (svgSize) {
          width = svgSize.width;
          height = svgSize.height;
        }
      }
    }

    return {
      url,
      ok: true,
      content_type: contentType,
      bytes,
      width,
      height,
      error: null,
    };
  } catch (err) {
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "Timed out fetching image"
        : err instanceof Error
          ? err.message
          : "Failed to fetch image";
    return {
      url,
      ok: false,
      content_type: null,
      bytes: null,
      width: fallbackWidth,
      height: fallbackHeight,
      error: message,
    };
  } finally {
    clearTimeout(timer);
  }
}
