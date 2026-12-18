import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { store } from "../../src/app/store/store";
import { ThemeProvider } from "../../src/features/theme";
import { LoginPage } from "../../src/pages/login-page/login-page";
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

describe("LoginPage", () => {
  it("shows a session notice passed through route state", () => {
    render(
      <ThemeProvider>
        <Provider store={store}>
          <MemoryRouter
            initialEntries={[
              {
                pathname: "/login",
                state: {
                  authNotice: "Your session has expired. Please sign in again.",
                },
              },
            ]}
          >
            <Routes>
              <Route path="/login" element={<LoginPage />} />
            </Routes>
          </MemoryRouter>
        </Provider>
      </ThemeProvider>,
    );

    expect(
      screen.getByText("Your session has expired. Please sign in again."),
    ).toBeInTheDocument();
  });
});
