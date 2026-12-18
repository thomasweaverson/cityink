import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthSession } from "../../../src/entities/user";
import { LoginForm } from "../../../src/features/auth/ui/login-form";
import { RegisterForm } from "../../../src/features/auth/ui/register-form";
import { store } from "../../../src/app/store/store";
import { baseApi } from "../../../src/shared/api/base-api";
import { jsonResponse, mockFetch } from "../../helpers/mock-fetch";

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

function renderWithRoutes(element: ReactNode, initialPath = "/login") {
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={element} />
          <Route path="/register" element={element} />
          <Route path="/map" element={<div>Map destination</div>} />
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

describe("LoginForm", () => {
  it("shows client validation errors without sending a request", async () => {
    const fetchMock = mockFetch(() => jsonResponse(null));
    renderWithRoutes(<LoginForm />);

    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("validates email format", async () => {
    const fetchMock = mockFetch(() => jsonResponse(null));
    renderWithRoutes(<LoginForm />);

    await userEvent.type(screen.getByLabelText("Email"), "not-an-email");
    await userEvent.type(screen.getByLabelText("Password"), "password1234");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows an error for wrong credentials", async () => {
    mockFetch(({ method, path }) => {
      if (method === "POST" && path === "/api/auth/sign-in/email") {
        return jsonResponse(
          { message: "Invalid email or password", code: "INVALID_EMAIL_OR_PASSWORD" },
          401,
        );
      }
      return jsonResponse(null);
    });
    renderWithRoutes(<LoginForm />);

    await userEvent.type(screen.getByLabelText("Email"), "user@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "wrong-password");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password.",
    );
    expect(screen.queryByText("Map destination")).not.toBeInTheDocument();
  });

  it("shows a server/database warning when sign-in fails with 500", async () => {
    mockFetch(({ method, path }) => {
      if (method === "POST" && path === "/api/auth/sign-in/email") {
        return jsonResponse(
          { error: { code: "INTERNAL_ERROR", message: "Internal server error" } },
          500,
        );
      }
      return jsonResponse(null);
    });
    renderWithRoutes(<LoginForm />);

    await userEvent.type(screen.getByLabelText("Email"), "user@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "password1234");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The server encountered an error. The backend or database may be unavailable. Please try again later.",
    );
    expect(screen.queryByText("Map destination")).not.toBeInTheDocument();
  });

  it("shows a clear message when the origin is not allowed", async () => {
    mockFetch(({ method, path }) => {
      if (method === "POST" && path === "/api/auth/sign-in/email") {
        return jsonResponse(
          { code: "INVALID_ORIGIN", message: "Invalid origin" },
          403,
        );
      }
      return jsonResponse(null);
    });
    renderWithRoutes(<LoginForm />);

    await userEvent.type(screen.getByLabelText("Email"), "user@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "password1234");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This website address is not allowed to use authentication. Check FRONTEND_URL in the backend configuration.",
    );
  });

  it("signs in, confirms the session and navigates to the map", async () => {
    const fetchMock = mockFetch(({ method, path }) => {
      if (method === "POST" && path === "/api/auth/sign-in/email") {
        return jsonResponse({ redirect: false, user: session.user });
      }
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(session);
      }
      return jsonResponse(null);
    });
    renderWithRoutes(<LoginForm />);

    await userEvent.type(screen.getByLabelText("Email"), "user@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "password1234");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Map destination")).toBeInTheDocument();
    const signInCall = fetchMock.mock.calls.find(([input]) => {
      const request = input instanceof Request ? input : new Request(input);
      return request.url.endsWith("/api/auth/sign-in/email");
    });
    expect(signInCall).toBeDefined();
    expect(
      fetchMock.mock.calls.some(([input]) => {
        const request = input instanceof Request ? input : new Request(input);
        return request.method === "GET" && request.url.endsWith("/api/auth/get-session");
      }),
    ).toBe(true);
  });
});

describe("RegisterForm", () => {
  it("validates password length and confirmation", async () => {
    const fetchMock = mockFetch(() => jsonResponse(null));
    renderWithRoutes(<RegisterForm />, "/register");

    await userEvent.type(screen.getByLabelText("Email"), "new@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "short");
    await userEvent.type(screen.getByLabelText("Confirm password"), "different");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByText("Password must be at least 8 characters"),
    ).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows a duplicate email error on the email field", async () => {
    mockFetch(({ method, path }) => {
      if (method === "POST" && path === "/api/auth/sign-up/email") {
        return jsonResponse(
          {
            message: "User already exists",
            code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
          },
          422,
        );
      }
      return jsonResponse(null);
    });
    renderWithRoutes(<RegisterForm />, "/register");

    await userEvent.type(screen.getByLabelText("Email"), "exists@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "password1234");
    await userEvent.type(screen.getByLabelText("Confirm password"), "password1234");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByText(
        "An account with this email already exists. Try signing in.",
      ),
    ).toBeInTheDocument();
  });

  it("registers, confirms the session and navigates to the map", async () => {
    const fetchMock = mockFetch(({ method, path }) => {
      if (method === "POST" && path === "/api/auth/sign-up/email") {
        return jsonResponse({ user: session.user });
      }
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(session);
      }
      return jsonResponse(null);
    });
    renderWithRoutes(<RegisterForm />, "/register");

    await userEvent.type(screen.getByLabelText("Email"), "new@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "password1234");
    await userEvent.type(screen.getByLabelText("Confirm password"), "password1234");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Map destination")).toBeInTheDocument();
    const signUpCall = fetchMock.mock.calls.find(([input]) => {
      const request = input instanceof Request ? input : new Request(input);
      return request.url.endsWith("/api/auth/sign-up/email");
    });
    expect(signUpCall).toBeDefined();
    const request = signUpCall?.[0];
    if (request instanceof Request) {
      const body: unknown = await request.clone().json();
      expect(body).toEqual({ email: "new@example.com", password: "password1234" });
    }
  });
});
