import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

describe("sign-in preview", () => {
  it("announces that sign-in is unavailable and disables all credential controls", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Sign in to FluxOS" }),
    ).toBeDefined();
    expect(
      screen.getByRole("form", {
        name: "Sign in to FluxOS",
        description: "Sign-in is unavailable in this development build.",
      }),
    ).toBeDefined();

    const username = screen.getByLabelText<HTMLInputElement>("Username");
    const password = screen.getByLabelText<HTMLInputElement>("Password");
    const submit = screen.getByRole<HTMLButtonElement>("button", {
      name: "Sign in",
    });
    expect([username.disabled, password.disabled, submit.disabled]).toEqual([
      true,
      true,
      true,
    ]);
    expect([username.name, password.name]).toEqual(["", ""]);
  });

  it("cancels submission even if a submit event reaches the form", () => {
    render(<App />);
    const form = screen.getByRole<HTMLFormElement>("form", {
      name: "Sign in to FluxOS",
    });
    expect(fireEvent.submit(form)).toBe(false);
    expect([...new FormData(form)]).toEqual([]);
  });

  it("uses the initial document theme and saves only explicit selections", () => {
    document.documentElement.dataset.theme = "dark";
    render(<App />);
    const theme = screen.getByRole("button", { name: "Dark mode" });

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(theme.getAttribute("aria-pressed")).toBe("true");
    expect(localStorage.length).toBe(0);
    fireEvent.click(theme);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("fluxos.theme")).toBe("light");
    expect(theme.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(theme);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(theme.getAttribute("aria-pressed")).toBe("true");
    expect(localStorage.getItem("fluxos.theme")).toBe("dark");
    expect(localStorage.length).toBe(1);
  });

  it("switches themes even if the browser rejects writes", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage full", "QuotaExceededError");
    });
    render(<App />);
    const toggle = screen.getByRole("button", { name: "Dark mode" });
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.length).toBe(0);
  });
});
