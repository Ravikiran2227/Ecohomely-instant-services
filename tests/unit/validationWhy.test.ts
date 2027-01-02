import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/errors";
import { validationWhy } from "@/instant/QueuePages";

describe("why a job cannot be validated", () => {
  it("words the server's codes and stays quiet without them", () => {
    const e = new ApiError("conflict", "This job cannot be validated.", null, { validation_failures: ["territory_missing", "schedule_in_past"] });
    expect(validationWhy(e)).toBe(" Why: the booking has no service territory; the visit time is too close or already past.");
    expect(validationWhy(new Error("x"))).toBe("");
  });
});
