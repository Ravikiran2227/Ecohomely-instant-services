/** Instant coupons (contract 17.2, E-360..E-364). Amounts are integer paise; a percent value is a whole percent. */
import { z } from "zod";

export const CouponSchema = z.object({
  id: z.string(),
  code: z.string(),
  discount_type: z.enum(["percent", "fixed"]),
  value: z.number().int(),
  status: z.enum(["proposed", "live", "rejected", "stopped"]),
  valid_from: z.string(),
  valid_to: z.string(),
  per_person_limit: z.number().int(),
  total_budget_minor: z.number().int(),
  spent_minor: z.number().int(),
  min_order_minor: z.number().int(),
});
export type Coupon = z.infer<typeof CouponSchema>;
export type NewCoupon = Pick<Coupon, "code" | "discount_type" | "value" | "valid_from" | "valid_to" | "per_person_limit" | "total_budget_minor" | "min_order_minor">;
export type CouponDecision = { kind: "coupon_offer" | "coupon_budget"; decision: "approve" | "reject"; reason_code?: string };

export type CouponsApi = {
  list(): Promise<Coupon[]>;
  propose(body: NewCoupon): Promise<unknown>;
  decide(id: string, body: CouponDecision): Promise<unknown>;
  stop(id: string, reasonCode: string): Promise<unknown>;
};
