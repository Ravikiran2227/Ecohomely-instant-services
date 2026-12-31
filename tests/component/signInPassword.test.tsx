import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { App } from "@/App";
import { createMockApi } from "@/api/mock";

// The Firebase sign-in form (password field) over the offline mock.
function open() {
  const api = createMockApi();
  const resetPassword = vi.fn(async () => {});
  api.auth = { ...api.auth, kind: "firebase", resetPassword };
  render(<MemoryRouter initialEntries={["/sign-in"]}><App api={api} /></MemoryRouter>);
  return { resetPassword, ui: userEvent.setup() };
}

describe("sign-in password field", () => {
  it("shows and hides the password with the eye button", async () => {
    const { ui } = open();
    const field = await screen.findByLabelText("Password");
    expect(field.getAttribute("type")).toBe("password");
    await ui.click(screen.getByRole("button", { name: "Show password" }));
    expect(field.getAttribute("type")).toBe("text");
    await ui.click(screen.getByRole("button", { name: "Hide password" }));
    expect(field.getAttribute("type")).toBe("password");
  });

  it("asks for the email first, then sends the reset link", async () => {
    const { ui, resetPassword } = open();
    await ui.click(await screen.findByRole("button", { name: "Forgot password?" }));
    expect(screen.getByRole("alert").textContent).toContain("Enter your work email");
    expect(resetPassword).not.toHaveBeenCalled();
    await ui.type(screen.getByLabelText("Work email"), "staff.one@example.invalid");
    await ui.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(resetPassword).toHaveBeenCalledWith("staff.one@example.invalid");
    expect((await screen.findByRole("status")).textContent).toContain("reset link has been sent");
  });
});
