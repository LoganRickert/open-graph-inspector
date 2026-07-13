import { useState } from "react";
import type { FormEvent } from "react";
import { Code2, Link2, LoaderCircle, Search } from "lucide-react";
import {
  inspectUrl,
  toDiscordPreview,
  toFacebookPreview,
  toLinkedInPreview,
  toMessengerPreview,
  toWhatsAppPreview,
  toXPreview,
} from "./api";
import { CodePreview } from "./components/CodePreview";
import { DiscordPreview } from "./components/DiscordPreview";
import { FacebookPreview } from "./components/FacebookPreview";
import { LinkedInPreview } from "./components/LinkedInPreview";
import { MessengerPreview } from "./components/MessengerPreview";
import { MetaChecks } from "./components/MetaChecks";
import { WhatsAppPreview } from "./components/WhatsAppPreview";
import { XPreview } from "./components/XPreview";
import type { InspectResult, PlatformId } from "./types";
import "./App.css";

const PLATFORMS: { id: PlatformId; label: string }[] = [
  { id: "facebook", label: "Facebook" },
  { id: "messenger", label: "Messenger" },
  { id: "x", label: "X" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "discord", label: "Discord" },
  { id: "code", label: "Code" },
];

function normalizeInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export default function App() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InspectResult | null>(null);
  const [platform, setPlatform] = useState<PlatformId>("facebook");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const target = normalizeInput(url);
    if (!target) {
      setError("Enter a URL to inspect");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await inspectUrl(target);
      setResult(data);
      setUrl(target);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="page__glow" aria-hidden />
      <div className="page__grid" aria-hidden />

      <header className="hero">
        <p className="hero__brand">
          <Link2 size={28} aria-hidden />
          Open Graph Inspector
        </p>
        <h1 className="hero__headline">See how your link unfurls</h1>

        <form className="inspect-form" onSubmit={onSubmit}>
          <label className="sr-only" htmlFor="url">
            URL
          </label>
          <div className="inspect-form__field">
            <Search className="inspect-form__icon" size={20} aria-hidden />
            <input
              id="url"
              name="url"
              type="text"
              inputMode="url"
              autoComplete="url"
              placeholder="https://localhost:3001 or https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={loading}
            />
          </div>
          <button type="submit" className="inspect-form__submit" disabled={loading}>
            {loading ? (
              <>
                <LoaderCircle className="spin" size={18} aria-hidden />
                Inspecting
              </>
            ) : (
              <>
                <Search size={18} aria-hidden />
                Inspect
              </>
            )}
          </button>
        </form>

        {error ? <p className="hero__error" role="alert">{error}</p> : null}
      </header>

      {result ? (
        <section className="results" aria-live="polite">
          <div className="results__meta">
            <p>
              Fetched <span>{result.final_url}</span>
              {result.status_code ? ` (${result.status_code})` : null}
            </p>
          </div>

          <div className="tabs" role="tablist" aria-label="Platform previews">
            {PLATFORMS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={platform === item.id}
                className={platform === item.id ? "tabs__btn is-active" : "tabs__btn"}
                onClick={() => setPlatform(item.id)}
              >
                {item.id === "code" ? <Code2 size={16} aria-hidden /> : null}
                {item.label}
              </button>
            ))}
          </div>

          <div className="results__preview" role="tabpanel">
            {platform === "facebook" ? (
              <FacebookPreview data={toFacebookPreview(result)} />
            ) : null}
            {platform === "messenger" ? (
              <MessengerPreview data={toMessengerPreview(result)} />
            ) : null}
            {platform === "x" ? <XPreview data={toXPreview(result)} /> : null}
            {platform === "linkedin" ? (
              <LinkedInPreview data={toLinkedInPreview(result)} />
            ) : null}
            {platform === "whatsapp" ? (
              <WhatsAppPreview data={toWhatsAppPreview(result)} />
            ) : null}
            {platform === "discord" ? (
              <DiscordPreview data={toDiscordPreview(result)} />
            ) : null}
            {platform === "code" ? <CodePreview data={result} /> : null}
          </div>

          <MetaChecks data={result} />
        </section>
      ) : (
        <section className="empty">
          <p>Results appear here after you inspect a URL.</p>
        </section>
      )}
    </div>
  );
}
