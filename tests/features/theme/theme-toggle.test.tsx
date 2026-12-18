import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, ThemeToggle } from "../../../src/features/theme";
import { THEME_STORAGE_KEY } from "../../../src/features/theme/model/theme";
import {
  installMatchMedia,
  type MatchMediaController,
} from "../../helpers/match-media";

let media: MatchMediaController;

function renderToggle() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.removeProperty("color-scheme");
  media = installMatchMedia(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ThemeToggle", () => {
  it("describes system mode and switches to the opposite theme", async () => {
    media.setMatches(true);
    renderToggle();

    const toggle = screen.getByRole("button", {
      name: "Theme: System (dark). Switch to light theme.",
    });

    expect(toggle).toHaveAttribute("type", "button");

    await userEvent.click(toggle);

    expect(
      screen.getByRole("button", {
        name: "Theme: Light. Switch to dark theme.",
      }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("toggles between explicit light and dark preferences", async () => {
    renderToggle();

    const toggle = screen.getByRole("button", {
      name: "Theme: System (light). Switch to dark theme.",
    });

    await userEvent.click(toggle);

    expect(
      screen.getByRole("button", {
        name: "Theme: Dark. Switch to light theme.",
      }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    await userEvent.click(
      screen.getByRole("button", {
        name: "Theme: Dark. Switch to light theme.",
      }),
    );

    expect(
      screen.getByRole("button", {
        name: "Theme: Light. Switch to dark theme.",
      }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
