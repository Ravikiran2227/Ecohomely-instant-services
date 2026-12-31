import { describe, expect, it } from "vitest";
import { applicationView } from "@/api/real/gates";

const view = (status: string) => applicationView({ id: "wap-1", status: "approved", requested_pincodes: [], approved_pincodes: [], documents: [], training_assignment_status: status });

describe("training status read from the server", () => {
  it("reads the server's approved as passed and retraining_required as failed", () => {
    expect(view("approved").training.status).toBe("passed");
    expect(view("approved").gates[4]?.state).toBe("passed");
    expect(view("retraining_required").training.status).toBe("failed");
    expect(view("assessment_required").training.status).toBe("assigned");
  });
});
