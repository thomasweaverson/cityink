import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "../../../src/features/theme";
import { useTheme } from "../../../src/features/theme/model/theme-context";
import { THEME_STORAGE_KEY } from "../../../src/features/theme/model/theme";
import {
  installMatchMedia,
  type MatchMediaController,
} from "../../helpers/match-media";

function wrapper({ children }: { children: ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

function renderTheme() {
  return renderHook(() => useTheme(), { wrapper });
}

function getThemeColorMeta(): HTMLMetaElement {
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );

  if (!meta) {
    throw new Error("theme-color meta element is missing");
  }

  return meta;
}

let media: MatchMediaController;

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.removeProperty("color-scheme");
  document.head.innerHTML = '<meta name="theme-color" content="#f6f7fb" />';
  media = installMatchMedia(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ThemeProvider", () => {
  it("follows the system color scheme when no preference is stored", () => {
    media.setMatches(true);

    const { result } = renderTheme();

    expect(result.current.preference).toBe("system");
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(getThemeColorMeta().content).toBe("#0b1220");
  });

  it("lets a stored explicit preference override the system scheme", () => {
    media.setMatches(true);
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");

    const { result } = renderTheme();

    expect(result.current.preference).toBe("light");
    expect(result.current.resolvedTheme).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(getThemeColorMeta().content).toBe("#f6f7fb");
  });

  it("toggles to the opposite explicit theme and persists it", () => {
    media.setMatches(true);
    const { result } = renderTheme();

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.preference).toBe("light");
    expect(result.current.resolvedTheme).toBe("light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(getThemeColorMeta().content).toBe("#f6f7fb");

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.preference).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("reacts to system changes only while the preference is system", () => {
    const { result } = renderTheme();

    expect(result.current.resolvedTheme).toBe("light");

    act(() => {
      media.setMatches(true);
    });

    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    act(() => {
      result.current.setPreference("light");
    });

    act(() => {
      media.setMatches(false);
      media.setMatches(true);
    });

    expect(result.current.resolvedTheme).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("accepts an explicit system preference again", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    media.setMatches(true);

    const { result } = renderTheme();

    expect(result.current.resolvedTheme).toBe("light");

    act(() => {
      result.current.setPreference("system");
    });

    expect(result.current.resolvedTheme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("system");
  });

  it("syncs changes from other tabs through the storage event", () => {
    const { result } = renderTheme();

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: THEME_STORAGE_KEY,
          newValue: "dark",
        }),
      );
    });

    expect(result.current.preference).toBe("dark");
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: THEME_STORAGE_KEY,
          newValue: null,
        }),
      );
    });

    expect(result.current.preference).toBe("system");
    expect(result.current.resolvedTheme).toBe("light");
  });

  it("still switches in memory when writing to localStorage fails", () => {
    const { result } = renderTheme();

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage blocked");
    });

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.preference).toBe("dark");
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("throws a clear error when useTheme is used outside the provider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => renderHook(() => useTheme())).toThrow(
      "useTheme must be used within ThemeProvider",
    );

    consoleError.mockRestore();
  });
});
