import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { tagsToMetaHtml } from "../api";
import type { InspectResult } from "../types";

type Props = { data: InspectResult };

export function CodePreview({ data }: Props) {
  const [copied, setCopied] = useState(false);
  const code = tagsToMetaHtml(data);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code || "(no meta tags found)");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article className="preview preview-code">
      <div className="preview-code__toolbar">
        <span>Extracted meta tags</span>
        <button type="button" className="preview-code__copy" onClick={handleCopy}>
          {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="preview-code__pre">
        <code>{code || "<!-- No property/name meta tags found -->"}</code>
      </pre>
    </article>
  );
}
