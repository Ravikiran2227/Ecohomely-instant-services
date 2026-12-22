import { z } from "zod";
import { CouponSchema, type CouponsApi } from "../coupons";
import type { Http } from "./http";

const List = z.object({ items: z.array(CouponSchema) });
const one = (id: string) => `/operations/coupons/${encodeURIComponent(id)}`;

export function createRealCoupons(http: Http): CouponsApi {
  return {
    list: async () => List.parse(await http.get("/operations/coupons")).items,
    propose: (body) => http.post("/operations/coupons", body),
    decide: (id, body) => http.post(`${one(id)}/decision`, body),
    stop: (id, reason_code) => http.post(`${one(id)}/stop`, { reason_code }),
  };
}
