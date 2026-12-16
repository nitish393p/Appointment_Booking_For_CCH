import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import InstallAppButton from "../src/components/InstallAppButton.jsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("install app button", () => {
  it("uses the browser install prompt when available", async () => {
    const prompt = vi.fn();
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(event, {
      prompt,
      userChoice: Promise.resolve({ outcome: "accepted" }),
    });

    render(<InstallAppButton />);
    await act(async () => window.dispatchEvent(event));
    fireEvent.click(screen.getByRole("button", { name: "Install CyberCase app" }));

    await waitFor(() => expect(prompt).toHaveBeenCalledOnce());
    expect((await screen.findByRole("status")).textContent).toContain("finish installing CyberCase");
  });

  it("shows platform instructions when a browser install prompt is unavailable", () => {
    render(<InstallAppButton />);
    fireEvent.click(screen.getByRole("button", { name: "Install CyberCase app" }));

    const dialog = screen.getByRole("dialog", { name: "Install CyberCase" });
    expect(dialog.textContent).toContain("iPhone or iPad");
    expect(dialog.textContent).toContain("Android");
    expect(dialog.textContent).toContain("Desktop");
  });

  it("shows installed state after the browser reports installation", async () => {
    render(<InstallAppButton />);
    await act(async () => window.dispatchEvent(new Event("appinstalled")));

    expect(screen.getByRole("button", { name: "CyberCase is installed" }).disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toContain("CyberCase is installed");
  });
});
