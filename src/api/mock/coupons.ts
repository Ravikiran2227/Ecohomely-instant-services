import { ApiError } from "../errors";
import type { Coupon, CouponsApi } from "../coupons";

/** Synthetic coupons. Two-person approval is the server's rule; here one approval of each kind makes it live. */
export function createCouponsMock(): CouponsApi {
  const rows: Coupon[] = [];
  const approved = new Map<string, Set<string>>();
  const find = (id: string) => {
    const row = rows.find((c) => c.id === id);
    if (!row) throw new ApiError("not_found", "No such coupon.", "coupon_not_found");
    return row;
  };
  return {
    list: async () => structuredClone(rows),
    propose: async (body) => {
      const code = body.code.toUpperCase();
      if (rows.some((c) => c.code === code)) throw new ApiError("conflict", "This code exists.", "code_exists");
      rows.push({ ...body, code, id: `cp-${rows.length + 1}`, status: "proposed", spent_minor: 0 });
    },
    decide: async (id, { kind, decision }) => {
      const row = find(id);
      if (decision === "reject") { row.status = "rejected"; return; }
      const done = approved.get(id) ?? new Set<string>();
      approved.set(id, done.add(kind));
      if (done.size === 2) row.status = "live";
    },
    stop: async (id) => { find(id).status = "stopped"; },
  };
}
