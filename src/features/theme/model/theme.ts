export type Theme = "light" | "dark";

export type ThemePreference = Theme | "system";

export const THEME_STORAGE_KEY = "cityink:theme:v1";

export const DARK_MODE_QUERY = "(prefers-color-scheme: dark)";

const THEME_COLORS: Record<Theme, string> = {
  light: "#f6f7fb",
  dark: "#0b1220",
};

const THEME_SWITCHING_CLASS = "theme-switching";

export function parseThemePreference(value: unknown): ThemePreference {
  return value === "light" || value === "dark" || value === "system"
    ? value
    : "system";
}

export function resolveTheme(
  preference: ThemePreference,
  systemTheme: Theme,
): Theme {
  return preference === "system" ? systemTheme : preference;
}

export function readSystemTheme(): Theme {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return "light";
  }

  return window.matchMedia(DARK_MODE_QUERY).matches ? "dark" : "light";
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  const isThemeChange = root.dataset.theme !== undefined;

  if (isThemeChange) {
    root.classList.add(THEME_SWITCHING_CLASS);
  }

  root.dataset.theme = theme;
  root.style.colorScheme = theme;

  document
    .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLORS[theme]);

  if (isThemeChange) {
    void root.offsetWidth;
    root.classList.remove(THEME_SWITCHING_CLASS);
  }
}
