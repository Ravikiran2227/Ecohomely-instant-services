import type { PartnerApplication } from "@/api/work";
import { Badge } from "@/ui/primitives";

/** The seven gates (WRK-GAT-001) with who decided gates 3, 5 and 6: three different people for one partner. */
export function GateStrip({ app }: { app: PartnerApplication }) {
  // The real staff read carries no names: a passed gate must not read as decided by nobody.
  const by = (name: string | null, gate: number) => name ?? (app.gates.some((g) => g.gate === gate && g.state === "passed") ? "not shown here" : "nobody yet");
  return (
    <div className="space-y-2">
      <ol aria-label={`Gates for ${app.partnerId}`} className="flex flex-wrap gap-1.5">
        {app.gates.map((g) => (
          <li key={g.gate}>
            <Badge tone={g.state === "passed" ? "ok" : g.state === "failed" ? "warn" : "neutral"}>{g.gate} {g.name}: {g.state}</Badge>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted">
        Verified by {by(app.verifiedByName, 3)} · trained by {by(app.trainedByName, 5)} · activated by {by(app.activatedByName, 6)}.
        Gates 3, 5 and 6 must be decided by three different people.
      </p>
    </div>
  );
}
