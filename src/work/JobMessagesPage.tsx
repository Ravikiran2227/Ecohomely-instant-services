import { useState } from "react";
import { Button, Card, Input, PageHeader } from "@/ui/primitives";
import type { JobMessage } from "@/api/work";
import { useAction, useApi } from "./common";

/** One booking's customer and partner chat, opened for a stated reason. The server logs every view. */
export function JobMessagesPage() {
  const { user, api } = useApi();
  const act = useAction(() => {});
  const [jobId, setJobId] = useState("");
  const [reason, setReason] = useState("");
  const [items, setItems] = useState<JobMessage[] | null>(null);
  const change = (set: (v: string) => void) => (v: string) => { set(v); setItems(null); };
  return (
    <div className="space-y-4">
      <PageHeader title="Booking chat" subtitle="For a complaint or a safety case. Each view is logged with your reason." />
      {act.banner}
      <Card className="space-y-2">
        <Input aria-label="Booking id" placeholder="Booking id" value={jobId} maxLength={64} onChange={(e) => change(setJobId)(e.target.value)} />
        <Input aria-label="Reason" placeholder="Reason" value={reason} maxLength={300} onChange={(e) => change(setReason)(e.target.value)} />
        <Button disabled={!jobId.trim() || reason.trim().length < 3 || act.busy}
          onClick={() => void act.run(async () => { setItems(await api.gates.jobMessages(user, jobId.trim(), reason.trim())); }, "Messages shown.")}>Show messages</Button>
      </Card>
      {items?.length === 0 ? <p className="text-sm text-muted">No messages on this booking.</p> : null}
      {items?.map((m) => (
        <Card key={m.id} className="space-y-1">
          <p className="text-xs text-muted">{m.sender} · {new Date(m.created_at).toLocaleString("en-IN")}</p>
          <p className="text-sm">{m.body}</p>
        </Card>
      ))}
    </div>
  );
}
