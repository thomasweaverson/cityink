import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { store } from "../../src/app/store/store";
import { ThemeProvider } from "../../src/features/theme";
import { MapHeader } from "../../src/widgets/map-header";
import { installMatchMedia } from "../helpers/match-media";

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.removeProperty("color-scheme");
  installMatchMedia(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("MapHeader theme toggle", () => {
  it("renders the toggle after the save indicator and before the user controls", () => {
    render(
      <ThemeProvider>
        <Provider store={store}>
          <MapHeader
            userEmail="user@example.com"
            onSignOut={vi.fn()}
            isSigningOut={false}
            onRetrySync={vi.fn()}
          />
        </Provider>
      </ThemeProvider>,
    );

    const saveStatus = screen.getByText("Saved");
    const themeToggle = screen.getByRole("button", { name: /^Theme:/ });
    const userEmail = screen.getByText("user@example.com");
    const signOut = screen.getByRole("button", { name: "Sign out" });

    expect(
      saveStatus.compareDocumentPosition(themeToggle) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      themeToggle.compareDocumentPosition(userEmail) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      userEmail.compareDocumentPosition(signOut) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
