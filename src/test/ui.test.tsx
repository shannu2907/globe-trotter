// @vitest-environment jsdom
import { afterEach, describe, it, expect, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { SearchBar } from "../components/SearchBar";
import { SettingsPanel, Tutorial } from "../components/Panels";
import { searchPlaces } from "../services/places";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
describe("essential explorer UI", () => {
  it("selects a featured destination from keyboard search", () => {
    const select = vi.fn();
    render(<SearchBar onSelect={select} />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(select).toHaveBeenCalledWith(
      expect.objectContaining({ id: "tokyo" }),
    );
  });
  it("does not enable the camera until explicitly selected", () => {
    const enable = vi.fn(),
      close = vi.fn();
    render(<Tutorial first onEnable={enable} onClose={close} />);
    expect(enable).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Explore with mouse first"));
    expect(close).toHaveBeenCalledOnce();
    expect(enable).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Enable gesture controls"));
    expect(enable).toHaveBeenCalledOnce();
  });
  it("updates accessible settings switches", () => {
    const change = vi.fn();
    render(
      <SettingsPanel
        settings={{
          sensitivity: 1,
          preview: true,
          quality: "balanced",
          terrain: false,
          buildings: false,
          markers: true,
        }}
        onChange={change}
        onClose={() => {}}
      />,
    );
    fireEvent.click(
      screen.getByRole("switch", { name: "Location markers" }),
    );
    expect(change).toHaveBeenCalledWith(
      expect.objectContaining({ markers: false }),
    );
  });
  it("handles search network failures", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(
      new Error("Network unavailable"),
    );
    render(<SearchBar onSelect={() => {}} />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "Tokyo" } });
    await waitFor(
      () =>
        expect(
          screen.getByText(/Showing matching featured places/),
        ).toBeTruthy(),
      { timeout: 3000 },
    );
    expect(screen.getByRole("option").textContent).toContain("Tokyo");
  });
  it("rejects rate-limited geocoding requests", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("", { status: 429 }),
    );
    await expect(
      searchPlaces("Paris", new AbortController().signal),
    ).rejects.toThrow("Search is busy");
  });
});
