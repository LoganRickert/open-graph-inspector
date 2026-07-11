const MAX_REDIRECTS = 10;
const FETCH_TIMEOUT_MS = 10_000;
const MAX_BODY_BYTES = 512 * 1024;

const USER_AGENT =
  "Mozilla/5.0 (compatible; OpenGraphInspector/1.0;) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

export class FetchError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
    this.name = "FetchError";
  }
}

export function validateUrlScheme(raw: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new FetchError("Invalid URL");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new FetchError("Only http and https URLs are supported");
  }

  return parsed;
}

export type FetchPageResult = {
  finalUrl: string;
  statusCode: number;
  html: string;
};

export async function fetchPage(inputUrl: string): Promise<FetchPageResult> {
  let current = validateUrlScheme(inputUrl);
  let redirects = 0;

  while (true) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(current.href, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });

      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location) {
          throw new FetchError("Redirect response missing Location header", 502);
        }
        redirects += 1;
        if (redirects > MAX_REDIRECTS) {
          throw new FetchError("Too many redirects", 502);
        }
        current = new URL(location, current.href);
        if (current.protocol !== "http:" && current.protocol !== "https:") {
          throw new FetchError("Redirected to a non-http URL", 502);
        }
        continue;
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (
        contentType &&
        !contentType.includes("text/html") &&
        !contentType.includes("application/xhtml") &&
        !contentType.includes("text/plain")
      ) {
        // Still try to parse; some servers mislabel HTML
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new FetchError("Empty response body", 502);
      }

      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_BODY_BYTES) {
          reader.cancel().catch(() => undefined);
          break;
        }
        chunks.push(value);
      }

      const merged = new Uint8Array(total > MAX_BODY_BYTES ? MAX_BODY_BYTES : total);
      let offset = 0;
      for (const chunk of chunks) {
        const remaining = merged.length - offset;
        if (remaining <= 0) break;
        const slice = chunk.byteLength > remaining ? chunk.subarray(0, remaining) : chunk;
        merged.set(slice, offset);
        offset += slice.byteLength;
      }

      const html = new TextDecoder("utf-8", { fatal: false }).decode(merged);

      return {
        finalUrl: current.href,
        statusCode: response.status,
        html,
      };
    } catch (err) {
      if (err instanceof FetchError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new FetchError("Request timed out", 504);
      }
      const message = err instanceof Error ? err.message : "Failed to fetch URL";
      throw new FetchError(message, 502);
    } finally {
      clearTimeout(timer);
    }
  }
}
