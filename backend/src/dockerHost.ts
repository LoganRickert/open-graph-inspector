const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "0.0.0.0"]);

function envFlagEnabled(name: string): boolean | null {
  const raw = process.env[name];
  if (raw == null || raw.trim() === "") return null;
  const value = raw.trim().toLowerCase();
  if (value === "1" || value === "true" || value === "yes") return true;
  if (value === "0" || value === "false" || value === "no") return false;
  return null;
}

/** True unless REWRITE_LOCALHOST is explicitly disabled. */
export function shouldRewriteLocalhost(): boolean {
  const flagged = envFlagEnabled("REWRITE_LOCALHOST");
  if (flagged != null) return flagged;
  return true;
}

export function dockerHostGateway(): string {
  return process.env.DOCKER_HOST_GATEWAY?.trim() || "host.docker.internal";
}

function isLoopbackHost(hostname: string): boolean {
  return LOOPBACK_HOSTS.has(hostname.toLowerCase());
}

/**
 * Rewrite loopback hosts to the Docker host gateway so containers can reach
 * services running on the developer's machine.
 */
export function rewriteLocalhostForFetch(url: URL): URL {
  if (!shouldRewriteLocalhost()) return url;
  if (!isLoopbackHost(url.hostname)) return url;

  const rewritten = new URL(url.href);
  rewritten.hostname = dockerHostGateway();
  return rewritten;
}

/**
 * Map host.docker.internal back to localhost in URLs shown to the browser,
 * so previews and relative resolution stay user-friendly.
 */
export function restoreLocalhostForDisplay(url: URL): URL {
  if (!shouldRewriteLocalhost()) return url;
  if (url.hostname.toLowerCase() !== dockerHostGateway().toLowerCase()) return url;

  const restored = new URL(url.href);
  restored.hostname = "localhost";
  return restored;
}

export function rewriteLocalhostHref(href: string): string {
  try {
    return rewriteLocalhostForFetch(new URL(href)).href;
  } catch {
    return href;
  }
}
