import { useState } from "react";
import { usePolled } from "@/instant/hooks";
import { Badge, Button, Card, Input, PageHeader } from "@/ui/primitives";
import type { BankDetails } from "@/api/work";
import { Load, useAction, useApi } from "./common";

const rupees = (minor: number) => `₹${(minor / 100).toFixed(2)}`;

/** Partner withdrawals: check the request and the bank details, approve, then a second person records the transfer. */
export function WithdrawalsPage() {
  const { user, api } = useApi();
  const p = usePolled(() => api.gates.withdrawals(user), null);
  const act = useAction(p.reload);
  const [open, setOpen] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [bank, setBank] = useState<BankDetails | null>(null);
  const toggle = (id: string) => { setOpen(open === id ? null : id); setText(""); setBank(null); };
  const send = (id: string, action: "approve" | "reject" | "paid", done: string) =>
    void act.run(() => api.gates.withdrawalAction(user, id, action, text.trim()), done).then((ok) => { if (ok) toggle(id); });
  return (
    <div className="space-y-4">
      <PageHeader title="Partner withdrawals" subtitle="Check the bank details, approve, send the money from the ECOHOMELY account, then a different person records the bank reference." />
      {act.banner}
      <Load p={p}>
        {(rows) => rows.length === 0 ? <p className="text-sm text-muted">No withdrawal requests.</p> : (
          <div className="space-y-3">
            {rows.map((w) => (
              <Card key={w.id} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{rupees(w.amount_minor)} · {w.holder_name} · {w.ifsc} · ••••{w.account_last4}</span>
                  <Badge>{w.status}</Badge>
                  {w.status === "requested" || w.status === "approved" ? <Button onClick={() => toggle(w.id)}>{open === w.id ? "Close" : "Open"}</Button> : null}
                </div>
                {open === w.id ? (
                  <div className="space-y-2">
                    <Input aria-label="Reason or bank reference" placeholder="Reason, or bank reference" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} />
                    {bank ? <p className="text-sm">Account {bank.account_number} · {bank.ifsc} · {bank.holder_name}</p> : null}
                    <div className="flex flex-wrap gap-2">
                      <Button disabled={text.trim().length < 3 || act.busy}
                        onClick={() => void act.run(async () => { setBank(await api.gates.withdrawalBankDetails(user, w.id, text.trim())); }, "Bank details shown. This view is logged.")}>Show account number</Button>
                      {w.status === "requested" ? <Button disabled={act.busy} onClick={() => send(w.id, "approve", "Approved.")}>Approve</Button> : null}
                      {w.status === "approved" ? <Button disabled={text.trim().length < 3 || act.busy} onClick={() => send(w.id, "paid", "Marked paid.")}>Record transfer</Button> : null}
                      <Button disabled={text.trim().length < 3 || act.busy} onClick={() => send(w.id, "reject", "Rejected.")}>Reject</Button>
                    </div>
                  </div>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </Load>
    </div>
  );
}
