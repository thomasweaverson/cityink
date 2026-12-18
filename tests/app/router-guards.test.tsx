import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthSession } from "../../src/entities/user";
import { GuestRoute } from "../../src/app/router/guest-route";
import { ProtectedRoute } from "../../src/app/router/protected-route";
import { store } from "../../src/app/store/store";
import { baseApi } from "../../src/shared/api/base-api";
import { jsonResponse, mockFetch } from "../helpers/mock-fetch";

const session: AuthSession = {
  session: {
    id: "session-1",
    userId: "user-1",
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
  },
  user: {
    id: "user-1",
    name: "user",
    email: "user@example.com",
    emailVerified: false,
  },
};

function renderRoutes(initialPath: string) {
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<div>Login page</div>} />
            <Route path="/register" element={<div>Register page</div>} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/map" element={<div>Protected map page</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
}

beforeEach(() => {
  store.dispatch(baseApi.util.resetApiState());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("route guards", () => {
  it("redirects a guest from /map to /login", async () => {
    mockFetch(({ method, path }) => {
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(null);
      }
      return jsonResponse(null);
    });

    renderRoutes("/map");

    expect(await screen.findByText("Login page")).toBeInTheDocument();
    expect(screen.queryByText("Protected map page")).not.toBeInTheDocument();
  });

  it("allows an authenticated user to open /map", async () => {
    mockFetch(({ method, path }) => {
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(session);
      }
      return jsonResponse(null);
    });

    renderRoutes("/map");

    expect(await screen.findByText("Protected map page")).toBeInTheDocument();
  });

  it("restores the session after reload and redirects guests-only routes", async () => {
    mockFetch(({ method, path }) => {
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(session);
      }
      return jsonResponse(null);
    });

    renderRoutes("/login");

    expect(await screen.findByText("Protected map page")).toBeInTheDocument();
  });

  it("shows a server error state on guest routes when session checking fails", async () => {
    mockFetch(() =>
      jsonResponse(
        { error: { code: "INTERNAL_ERROR", message: "Internal server error" } },
        500,
      ),
    );

    renderRoutes("/login");

    expect(
      await screen.findByText("Unable to verify your session"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "The server encountered an error. The backend or database may be unavailable. Please try again later.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
  });

  it("shows a retry state when session checking fails", async () => {
    const fetchMock = mockFetch(() => jsonResponse(null, 500));

    renderRoutes("/map");

    expect(
      await screen.findByText("Unable to verify your session"),
    ).toBeInTheDocument();

    const callsBefore = fetchMock.mock.calls.length;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(fetchMock.mock.calls.length).toBeGreaterThan(callsBefore);
  });
});
