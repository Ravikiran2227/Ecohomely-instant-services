import type { ReactNode } from "react";
import { Badge } from "@/ui/primitives";

/** A few values as chips, then "+N more" (all of them are in the side panel and in the tooltip). */
export function Chips({ items, show = 2, empty = "none" }: { items: string[]; show?: number; empty?: string }) {
  if (items.length === 0) return <span className="text-muted">{empty}</span>;
  return (
    <span className="flex flex-wrap gap-1" title={items.join(", ")}>
      {items.slice(0, show).map((i) => <Badge key={i}>{i}</Badge>)}
      {items.length > show ? <span className="text-xs text-muted">+{items.length - show} more</span> : null}
    </span>
  );
}

export function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="rounded-md border border-line bg-surface">
      <h3 className="flex items-center justify-between border-b border-line bg-canvas px-3 py-2 text-sm font-semibold">
        {title}{count !== undefined ? <span className="text-xs font-normal text-muted">{count}</span> : null}
      </h3>
      <div className="p-3 text-sm">{children}</div>
    </section>
  );
}
