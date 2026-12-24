import { useState } from "react";
import { toData, type FestivalOffer, type InstantSettingsData, type InstantSettingsView } from "@/api/instantSettings";
import { usePolled } from "@/instant/hooks";
import { Badge, Button, Card, Input, PageHeader } from "@/ui/primitives";
import { Field, Load, useAction, useApi } from "./common";

const rupees = (minor: number) => String(minor / 100);
const paise = (text: string) => Math.round(Number(text) * 100);
const validPrice = (text: string) => /^\d+(\.\d{1,2})?$/.test(text) && paise(text) >= 100 && paise(text) <= 10_000_000;
const percent = (bps: number) => String(bps / 100);
const validPercent = (text: string, min: number, max: number) => /^\d+(\.\d{1,2})?$/.test(text) && Number(text) >= min && Number(text) <= max;
const NO_OFFER: FestivalOffer = { title: "", message: "", starts_on: "", ends_on: "", active: true };

type SectionProps = { view: InstantSettingsView; busy: boolean; save: (patch: Partial<InstantSettingsData>) => void };

function Prices({ view, busy, save }: SectionProps) {
  const initial = () => Object.fromEntries(view.packages.map((p) => [p.package_id, { base: rupees(p.base_minor), more: p.additional_unit_minor === null ? null : rupees(p.additional_unit_minor) }]));
  const [form, setForm] = useState(initial);
  const ok = Object.values(form).every((f) => validPrice(f.base) && (f.more === null || validPrice(f.more)));
  return (
    <section aria-label="Prices">
      <Card className="space-y-3">
        <h2 className="text-base font-semibold">Prices per bathroom (₹, GST is added at payment)</h2>
        {Object.entries(form).map(([id, f]) => (
          <div key={id} className="grid gap-3 md:grid-cols-3">
            <code className="self-end text-sm">{id}</code>
            <Field label={`${id}: first bathroom`}>{(x) => <Input id={x} inputMode="decimal" value={f.base} disabled={!view.can_edit} onChange={(e) => setForm({ ...form, [id]: { ...f, base: e.target.value } })} />}</Field>
            {f.more === null ? <p className="self-end text-sm">One bathroom only</p> : (
              <Field label={`${id}: each extra bathroom`}>{(x) => <Input id={x} inputMode="decimal" value={f.more ?? ""} disabled={!view.can_edit} onChange={(e) => setForm({ ...form, [id]: { ...f, more: e.target.value } })} />}</Field>
            )}
          </div>
        ))}
        {view.can_edit ? (
          <Button disabled={busy || !ok} onClick={() => save({ prices: Object.fromEntries(Object.entries(form).map(([id, f]) => [id, { base_minor: paise(f.base), additional_unit_minor: f.more === null ? null : paise(f.more) }])) })}>Save prices</Button>
        ) : null}
      </Card>
    </section>
  );
}

function Rules({ view, busy, save }: SectionProps) {
  const initial = () => ({
    discounts: [0, 1, 2].map((i) => percent(view.rules.booking_discounts_bps[i] ?? 0)),
    deduction: view.rules.cancellation_deduction_bps === null ? "" : percent(view.rules.cancellation_deduction_bps),
  });
  const [form, setForm] = useState(initial);
  const ok = form.discounts.every((d) => validPercent(d, 0, 50)) && (form.deduction === "" || validPercent(form.deduction, 10, 30));
  return (
    <section aria-label="Discount and cancellation rules">
      <Card className="space-y-3">
        <h2 className="text-base font-semibold">Discounts and cancellation</h2>
        {!view.saved ? <p className="text-sm">Not saved yet: no discount or deduction applies until you save.</p> : null}
        <div className="grid gap-3 md:grid-cols-3">
          {["First", "Second", "Third"].map((name, i) => (
            <Field key={name} label={`${name} booking discount (%)`}>{(x) => <Input id={x} inputMode="decimal" value={form.discounts[i] ?? ""} disabled={!view.can_edit} onChange={(e) => setForm({ ...form, discounts: form.discounts.map((d, j) => (j === i ? e.target.value : d)) })} />}</Field>
          ))}
        </div>
        <Field label="Kept from a cancelled booking (10 to 30%, empty for none)">{(x) => <Input id={x} inputMode="decimal" value={form.deduction} disabled={!view.can_edit} onChange={(e) => setForm({ ...form, deduction: e.target.value })} />}</Field>
        <p className="text-sm">A customer cannot cancel once cleaning has started.</p>
        <p className="text-sm">Leave empty until the client gives the charges: no fee, full refund before the professional arrives, advance kept after arrival.</p>
        {view.can_edit ? (
          <Button disabled={busy || !ok} onClick={() => save({ rules: { booking_discounts_bps: form.discounts.map((d) => Math.round(Number(d) * 100)), cancellation_deduction_bps: form.deduction === "" ? null : Math.round(Number(form.deduction) * 100) } })}>Save rules</Button>
        ) : null}
      </Card>
    </section>
  );
}

function Offers({ view, busy, save }: SectionProps) {
  const [draft, setDraft] = useState(NO_OFFER);
  const ok = draft.title.trim() !== "" && draft.message.trim() !== "" && draft.starts_on !== "" && draft.ends_on >= draft.starts_on;
  const set = (patch: Partial<FestivalOffer>) => setDraft({ ...draft, ...patch });
  return (
    <section aria-label="Festival offers">
      <Card className="space-y-3">
        <h2 className="text-base font-semibold">Festival offers shown in the customer app</h2>
        <p className="text-sm">An offer is a message only. It does not change the amount the customer pays.</p>
        <ul className="space-y-2 text-sm">
          {view.offers.map((o, i) => (
            <li key={`${o.title}-${i}`} className="flex flex-wrap items-center gap-2">
              <Badge>{o.active ? "On" : "Off"}</Badge><strong>{o.title}</strong><span>{o.message}</span><span>{o.starts_on} to {o.ends_on}</span>
              {view.can_edit ? (
                <>
                  <Button variant="secondary" disabled={busy} onClick={() => save({ offers: view.offers.map((x, j) => (j === i ? { ...x, active: !x.active } : x)) })}>{o.active ? "Turn off" : "Turn on"}</Button>
                  <Button variant="secondary" disabled={busy} onClick={() => save({ offers: view.offers.filter((_, j) => j !== i) })}>Remove</Button>
                </>
              ) : null}
            </li>
          ))}
          {view.offers.length === 0 ? <li>No offers yet.</li> : null}
        </ul>
        {view.can_edit ? (
          <form aria-label="New offer" className="grid gap-3 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (ok) save({ offers: [...view.offers, draft] }); }}>
            <Field label="Title">{(x) => <Input id={x} maxLength={80} value={draft.title} onChange={(e) => set({ title: e.target.value })} />}</Field>
            <Field label="Message">{(x) => <Input id={x} maxLength={300} value={draft.message} onChange={(e) => set({ message: e.target.value })} />}</Field>
            <Field label="Starts">{(x) => <Input id={x} type="date" value={draft.starts_on} onChange={(e) => set({ starts_on: e.target.value })} />}</Field>
            <Field label="Ends">{(x) => <Input id={x} type="date" value={draft.ends_on} onChange={(e) => set({ ends_on: e.target.value })} />}</Field>
            <div className="md:col-span-2"><Button type="submit" disabled={busy || !ok}>Publish offer</Button></div>
          </form>
        ) : null}
      </Card>
    </section>
  );
}

export function InstantSettingsPage() {
  const { api } = useApi();
  const p = usePolled(() => api.instantSettings.get(), null);
  const act = useAction(p.reload);
  return (
    <div className="space-y-6">
      <PageHeader title="Instant prices, rules and offers" subtitle="Changes apply to new bookings only. A booked price never changes." />
      {act.banner}
      <Load p={p}>
        {(view) => {
          const save = (patch: Partial<InstantSettingsData>) =>
            void act.run(() => api.instantSettings.save(view.version, { ...toData(view), ...patch }), "Saved.");
          const props = { view, busy: act.busy, save };
          // A new version remounts the forms, so they show what the server stored.
          return <div key={view.version} className="space-y-4"><Prices {...props} /><Rules {...props} /><Offers {...props} /></div>;
        }}
      </Load>
    </div>
  );
}
