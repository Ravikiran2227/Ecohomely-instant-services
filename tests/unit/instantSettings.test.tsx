import { describe, expect, it } from "vitest";
import { toData } from "@/api/instantSettings";
import { createInstantSettingsMock } from "@/api/mock/instantSettings";
import { createCouponsMock } from "@/api/mock/coupons";

describe("Instant settings", () => {
  it("saves a new price, keeps the other sections and refuses a stale save", async () => {
    const api = createInstantSettingsMock();
    const view = await api.get();
    const data = toData(view);
    const saved = await api.save(view.version, { ...data, prices: { ...data.prices, "bathroom-basic": { base_minor: 60_000, additional_unit_minor: 60_000 } } });
    expect(saved.packages[0]?.base_minor).toBe(60_000);
    expect(saved.rules).toEqual(view.rules);
    await expect(api.save(view.version, data)).rejects.toThrow("reload");
  });
});

describe("Instant coupons", () => {
  it("goes live only after both approvals", async () => {
    const api = createCouponsMock();
    await api.propose({ code: "test10", discount_type: "percent", value: 10, valid_from: "2026-01-01T00:00:00Z", valid_to: "2026-02-01T00:00:00Z", per_person_limit: 1, total_budget_minor: 100_000, min_order_minor: 0 });
    const [c] = await api.list();
    await api.decide(c!.id, { kind: "coupon_offer", decision: "approve" });
    expect((await api.list())[0]?.status).toBe("proposed");
    await api.decide(c!.id, { kind: "coupon_budget", decision: "approve" });
    expect((await api.list())[0]?.status).toBe("live");
  });
});
