import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { buildMetaChecks, summarizeChecks, type CheckSeverity, type MetaCheck } from "../checks";
import type { InspectResult } from "../types";

type Props = {
  data: InspectResult;
};

function SeverityIcon({ severity }: { severity: CheckSeverity }) {
  if (severity === "success") return <CheckCircle2 size={20} aria-hidden />;
  if (severity === "error") return <XCircle size={20} aria-hidden />;
  return <AlertTriangle size={20} aria-hidden />;
}

function CheckRow({ check }: { check: MetaCheck }) {
  return (
    <li className={`meta-check meta-check--${check.severity}`}>
      <div className="meta-check__icon">
        <SeverityIcon severity={check.severity} />
      </div>
      <div className="meta-check__body">
        <div className="meta-check__heading">
          <h3 className="meta-check__title">{check.title}</h3>
          <code className="meta-check__tag">{check.tag}</code>
        </div>
        <pre className="meta-check__value">
          <code>{check.value ?? "(missing)"}</code>
        </pre>
        <p className="meta-check__detail">{check.detail}</p>
      </div>
    </li>
  );
}

export function MetaChecks({ data }: Props) {
  const checks = buildMetaChecks(data);
  const summary = summarizeChecks(checks);

  return (
    <section className="meta-checks" aria-label="Meta tags inspector">
      <div className="meta-checks__header">
        <h2 className="meta-checks__heading">Meta tags inspector</h2>
        <p className="meta-checks__summary">
          <span className="meta-checks__pill meta-checks__pill--error">{summary.errors} errors</span>
          <span className="meta-checks__pill meta-checks__pill--warning">
            {summary.warnings} warnings
          </span>
          <span className="meta-checks__pill meta-checks__pill--success">
            {summary.success} passed
          </span>
        </p>
      </div>
      <ul className="meta-checks__list">
        {checks.map((check) => (
          <CheckRow key={check.id} check={check} />
        ))}
      </ul>
    </section>
  );
}
