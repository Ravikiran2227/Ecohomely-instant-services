import { describe, expect, it } from "vitest";
import { accessOf, departmentsOf } from "@/work/staffAccess";

describe("staff list: access and departments", () => {
  it("lists each area once, in the order of the roles", () => {
    expect(accessOf(["IO", "BO"])).toEqual(["Instant jobs", "SOS", "Partner activation", "PIN codes", "Prices (view)"]);
    expect(accessOf([])).toEqual([]);
  });

  it("adds the departments the roles bring to the assigned ones", () => {
    expect(departmentsOf(["IO", "SA"], [])).toEqual([4]);
    expect(departmentsOf(["VO", "TR", "PM"], [12])).toEqual([2, 11, 12]);
  });
});
