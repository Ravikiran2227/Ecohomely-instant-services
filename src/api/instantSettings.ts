/** Admin-set Instant prices, discount and cancellation rules, and festival offers (owner, 2026-12-22). Amounts are integer paise. */
import { z } from "zod";

const Offer = z.object({ title: z.string(), message: z.string(), starts_on: z.string(), ends_on: z.string(), active: z.boolean() });
const Price = z.object({ base_minor: z.number().int(), additional_unit_minor: z.number().int().nullable() });
const Rules = z.object({ booking_discounts_bps: z.array(z.number().int()), cancellation_deduction_bps: z.number().int().nullable() });

export const InstantSettingsViewSchema = z.object({
  version: z.number().int(),
  saved: z.boolean(),
  can_edit: z.boolean(),
  packages: z.array(Price.extend({ package_id: z.string() })),
  rules: Rules,
  offers: z.array(Offer),
  updated_at: z.string().nullable(),
  updated_by: z.string().nullable(),
});
export type InstantSettingsView = z.infer<typeof InstantSettingsViewSchema>;
export type FestivalOffer = z.infer<typeof Offer>;
export type InstantSettingsData = {
  prices: Record<string, z.infer<typeof Price>>;
  rules: z.infer<typeof Rules>;
  offers: FestivalOffer[];
};

export type InstantSettingsApi = {
  get(): Promise<InstantSettingsView>;
  save(expectedVersion: number, data: InstantSettingsData): Promise<InstantSettingsView>;
};

/** The whole document as the server stores it, so saving one section keeps the others. */
export const toData = (v: InstantSettingsView): InstantSettingsData => ({
  prices: Object.fromEntries(v.packages.map((p) => [p.package_id, { base_minor: p.base_minor, additional_unit_minor: p.additional_unit_minor }])),
  rules: v.rules,
  offers: v.offers,
});
