import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AuthProvider } from "../src/context/AuthContext.jsx";
import Login from "../src/pages/Login.jsx";
import PasswordReset from "../src/pages/PasswordReset.jsx";
import { supabase } from "../src/lib/supabase.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("staff password reset", () => {
  it("requests a recovery link without revealing whether the email is registered", async () => {
    const resetRequest = vi.spyOn(supabase.auth, "resetPasswordForEmail");
    render(<AuthProvider><Login /></AuthProvider>);

    fireEvent.click(screen.getByRole("button", { name: "Forgot or set a new password?" }));
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: " staff@example.com " } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByRole("status")).toHaveProperty("textContent",
      expect.stringContaining("If an account exists"));
    expect(resetRequest).toHaveBeenCalledWith("staff@example.com", {
      redirectTo: `${window.location.origin}/reset-password`,
    });
  });

  it("rejects mismatched passwords and updates the password for a verified session", async () => {
    const updateUser = vi.spyOn(supabase.auth, "updateUser");
    render(<PasswordReset />);

    await screen.findByRole("heading", { name: "Set a new password" });
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "new-password-123" } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "different-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Set new password" }));

    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "The passwords do not match.");
    expect(updateUser).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "new-password-123" } });
    fireEvent.click(screen.getByRole("button", { name: "Set new password" }));

    expect(await screen.findByRole("heading", { name: "Password updated" })).toBeTruthy();
    await waitFor(() => expect(updateUser).toHaveBeenCalledWith({ password: "new-password-123" }));
    expect(screen.getByRole("link", { name: "Continue to the staff app" })).toBeTruthy();
  });
});
