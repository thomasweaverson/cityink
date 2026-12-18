import indexHtml from "../../../index.html?raw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "../../../src/features/theme/model/theme";
import {
  readThemePreference,
  writeThemePreference,
} from "../../../src/features/theme/model/theme-storage";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("theme storage", () => {
  it("defaults to system when nothing is stored", () => {
    expect(readThemePreference()).toBe("system");
  });

  it("accepts all supported preferences", () => {
    const preferences: ThemePreference[] = ["system", "light", "dark"];

    for (const preference of preferences) {
      writeThemePreference(preference);
      expect(readThemePreference()).toBe(preference);
    }
  });

  it("falls back to system for invalid stored values", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "midnight");

    expect(readThemePreference()).toBe("system");
  });

  it("does not fail when localStorage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage blocked");
    });

    expect(readThemePreference()).toBe("system");
    expect(() => writeThemePreference("dark")).not.toThrow();
  });

  it("keeps the pre-paint bootstrap aligned with runtime storage", () => {
    expect(indexHtml).toContain(THEME_STORAGE_KEY);
    expect(indexHtml).toContain('"system"');
    expect(indexHtml).toContain('"light"');
    expect(indexHtml).toContain('"dark"');
  });
});
