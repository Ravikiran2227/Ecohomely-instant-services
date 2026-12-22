import { useState } from "react";
import type { Coupon, NewCoupon } from "@/api/coupons";
import { formatDateTime, usePolled } from "@/instant/hooks";
import { formatInr } from "@/lib/money";
import { Badge, Button, Card, Input, PageHeader } from "@/ui/primitives";
import { Field, Load, selectClass, useAction, useApi } from "./common";

const EMPTY = { code: "", type: "percent" as Coupon["discount_type"], value: "", from: "", to: "", limit: "1", budget: "", min: "0" };
const paise = (t: string) => Math.round(Number(t) * 100);
const money = (t: string) => /^\d+(\.\d{1,2})?$/.test(t);

export function CouponsPage() {
  const { user, api } = useApi();
  const p = usePolled(() => api.coupons.list(), null);
  const act = useAction(p.reload);
  const [f, setF] = useState(EMPTY);
  const set = (patch: Partial<typeof EMPTY>) => setF({ ...f, ...patch });
  const isMarketing = user.roles.includes("MK");
  const isHead = user.roles.includes("DH") && user.headOf.includes(8);
  const isFinance = user.roles.includes("FA");
  const ok = /^[A-Za-z0-9]{4,32}$/.test(f.code) && money(f.value) && Number(f.value) > 0 && (f.type === "fixed" || (Number.isInteger(Number(f.value)) && Number(f.value) <= 100))
    && f.from !== "" && f.to > f.from && /^\d+$/.test(f.limit) && Number(f.limit) >= 1 && Number(f.limit) <= 100 && money(f.budget) && Number(f.budget) > 0 && money(f.min);

  function propose() {
    const body: NewCoupon = {
      code: f.code, discount_type: f.type, value: f.type === "percent" ? Number(f.value) : paise(f.value),
      valid_from: new Date(f.from).toISOString(), valid_to: new Date(f.to).toISOString(),
      per_person_limit: Number(f.limit), total_budget_minor: paise(f.budget), min_order_minor: paise(f.min),
    };
    void act.run(() => api.coupons.propose(body), "Coupon proposed. It needs two approvals.").then((done) => done && setF(EMPTY));
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Instant coupons" subtitle="Marketing proposes; the head of Marketing approves the offer and Finance approves the budget." />
      {act.banner}
      {isMarketing ? (
        <Card>
          <form aria-label="New coupon" className="grid gap-3 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); if (ok) propose(); }}>
            <Field label="Code">{(id) => <Input id={id} maxLength={32} value={f.code} onChange={(e) => set({ code: e.target.value })} />}</Field>
            <Field label="Type">{(id) => <select id={id} className={selectClass} value={f.type} onChange={(e) => set({ type: e.target.value as Coupon["discount_type"] })}><option value="percent">Percent</option><option value="fixed">Rupees off</option></select>}</Field>
            <Field label={f.type === "percent" ? "Percent off" : "Rupees off"}>{(id) => <Input id={id} inputMode="decimal" value={f.value} onChange={(e) => set({ value: e.target.value })} />}</Field>
            <Field label="Uses per customer">{(id) => <Input id={id} inputMode="numeric" value={f.limit} onChange={(e) => set({ limit: e.target.value })} />}</Field>
            <Field label="Starts">{(id) => <Input id={id} type="datetime-local" value={f.from} onChange={(e) => set({ from: e.target.value })} />}</Field>
            <Field label="Ends">{(id) => <Input id={id} type="datetime-local" value={f.to} onChange={(e) => set({ to: e.target.value })} />}</Field>
            <Field label="Total budget (₹)">{(id) => <Input id={id} inputMode="decimal" value={f.budget} onChange={(e) => set({ budget: e.target.value })} />}</Field>
            <Field label="Smallest order (₹)">{(id) => <Input id={id} inputMode="decimal" value={f.min} onChange={(e) => set({ min: e.target.value })} />}</Field>
            <div className="md:col-span-4"><Button type="submit" disabled={!ok || act.busy}>Propose coupon</Button></div>
          </form>
        </Card>
      ) : null}
      <Load p={p}>
        {(rows) => (
          <ul aria-label="Coupons" className="space-y-2 text-sm">
            {rows.length === 0 ? <li>No coupons yet.</li> : null}
            {rows.map((c) => (
              <li key={c.id}>
                <Card className="flex flex-wrap items-center gap-2">
                  <Badge>{c.status}</Badge><strong>{c.code}</strong>
                  <span>{c.discount_type === "percent" ? `${c.value}% off` : `${formatInr(c.value)} off`}</span>
                  <span>used {formatInr(c.spent_minor)} of {formatInr(c.total_budget_minor)}</span>
                  <span>{formatDateTime(Date.parse(c.valid_from))} to {formatDateTime(Date.parse(c.valid_to))}</span>
                  {c.status === "proposed" ? (["coupon_offer", "coupon_budget"] as const).filter((k) => (k === "coupon_offer" ? isHead : isFinance)).map((kind) => (
                    <span key={kind} className="flex gap-2">
                      <Button disabled={act.busy} onClick={() => void act.run(() => api.coupons.decide(c.id, { kind, decision: "approve" }), "Approved.")}>{kind === "coupon_offer" ? "Approve offer" : "Approve budget"}</Button>
                      <Button variant="secondary" disabled={act.busy} onClick={() => void act.run(() => api.coupons.decide(c.id, { kind, decision: "reject", reason_code: "not_approved" }), "Rejected.")}>Reject</Button>
                    </span>
                  )) : null}
                  {(c.status === "proposed" || c.status === "live") && (isMarketing || isHead) ? (
                    <Button variant="secondary" disabled={act.busy} onClick={() => void act.run(() => api.coupons.stop(c.id, "stopped_by_staff"), "Coupon stopped.")}>Stop</Button>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Load>
    </div>
  );
}
