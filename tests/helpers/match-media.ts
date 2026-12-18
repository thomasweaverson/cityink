import { vi } from "vitest";

const DARK_MODE_QUERY = "(prefers-color-scheme: dark)";

export interface MatchMediaController {
  setMatches: (matches: boolean) => void;
}

export function installMatchMedia(initialMatches: boolean): MatchMediaController {
  let currentMatches = initialMatches;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();

  const mediaQueryList = {
    get matches() {
      return currentMatches;
    },
    media: DARK_MODE_QUERY,
    onchange: null,
    addEventListener: (type: string, listener: unknown) => {
      if (type === "change" && typeof listener === "function") {
        listeners.add(listener as (event: MediaQueryListEvent) => void);
      }
    },
    removeEventListener: (type: string, listener: unknown) => {
      if (type === "change" && typeof listener === "function") {
        listeners.delete(listener as (event: MediaQueryListEvent) => void);
      }
    },
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => true,
  };

  const matchMedia = (query: string): MediaQueryList => {
    if (query !== DARK_MODE_QUERY) {
      throw new Error(`Unexpected media query: ${query}`);
    }

    return mediaQueryList as unknown as MediaQueryList;
  };

  vi.stubGlobal("matchMedia", matchMedia);

  return {
    setMatches(nextMatches: boolean) {
      currentMatches = nextMatches;

      for (const listener of listeners) {
        listener({
          matches: nextMatches,
          media: DARK_MODE_QUERY,
        } as MediaQueryListEvent);
      }
    },
  };
}
