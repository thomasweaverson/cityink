import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { store } from "../../../src/app/store/store";
import { authApi } from "../../../src/features/auth/api/auth-api";
import { bootstrapWorkspace } from "../../../src/features/auth/model/bootstrap-workspace";
import { baseApi } from "../../../src/shared/api/base-api";
import type { AuthSession } from "../../../src/entities/user";

interface MockRequest {
  method: string;
  path: string;
  body: unknown;
}

type MockHandler = (request: MockRequest) => Response | Promise<Response>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function mockApi(handler: MockHandler) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const method = request.method.toUpperCase();
    const text = method === "GET" || method === "HEAD" ? "" : await request.clone().text();
    const body: unknown = text.length > 0 ? JSON.parse(text) : undefined;

    return handler({
      method,
      path: new URL(request.url).pathname,
      body,
    });
  });

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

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

const map = {
  id: "map-1",
  name: "My World Map",
  createdAt: "2026-12-15T00:00:00.000Z",
  updatedAt: "2026-12-15T00:00:00.000Z",
};

beforeEach(() => {
  store.dispatch(baseApi.util.resetApiState());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("bootstrapWorkspace", () => {
  it("loads an existing map and objects without creating a map", async () => {
    const fetchMock = mockApi(({ method, path }) => {
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(session);
      }
      if (method === "GET" && path === "/api/maps/me") {
        return jsonResponse(map);
      }
      if (method === "GET" && path === "/api/maps/me/objects") {
        return jsonResponse([]);
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "Not found" } }, 404);
    });

    const result = await store.dispatch(bootstrapWorkspace()).unwrap();

    expect(result.map).toEqual(map);
    expect(result.objects).toEqual([]);
    expect(
      fetchMock.mock.calls.some(([input]) => {
        const request = input instanceof Request ? input : new Request(input);
        return request.method === "POST" && request.url.endsWith("/api/maps");
      }),
    ).toBe(false);
  });

  it("creates a map when the backend returns 404 MAP_NOT_FOUND", async () => {
    const fetchMock = mockApi(({ method, path }) => {
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(session);
      }
      if (method === "GET" && path === "/api/maps/me") {
        return jsonResponse(
          { error: { code: "MAP_NOT_FOUND", message: "Map not found" } },
          404,
        );
      }
      if (method === "POST" && path === "/api/maps") {
        return jsonResponse(map, 201);
      }
      if (method === "GET" && path === "/api/maps/me/objects") {
        return jsonResponse([]);
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "Not found" } }, 404);
    });

    const result = await store.dispatch(bootstrapWorkspace()).unwrap();

    expect(result.map).toEqual(map);
    const createCalls = fetchMock.mock.calls.filter(([input]) => {
      const request = input instanceof Request ? input : new Request(input);
      return request.method === "POST" && request.url.endsWith("/api/maps");
    });
    expect(createCalls).toHaveLength(1);
  });

  it("reloads the map after a 409 conflict during creation", async () => {
    let mapGetCount = 0;

    mockApi(({ method, path }) => {
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(session);
      }
      if (method === "GET" && path === "/api/maps/me") {
        mapGetCount += 1;
        if (mapGetCount === 1) {
          return jsonResponse(
            { error: { code: "MAP_NOT_FOUND", message: "Map not found" } },
            404,
          );
        }
        return jsonResponse(map);
      }
      if (method === "POST" && path === "/api/maps") {
        return jsonResponse(
          { error: { code: "MAP_ALREADY_EXISTS", message: "Map already exists" } },
          409,
        );
      }
      if (method === "GET" && path === "/api/maps/me/objects") {
        return jsonResponse([]);
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "Not found" } }, 404);
    });

    const result = await store.dispatch(bootstrapWorkspace()).unwrap();

    expect(result.map).toEqual(map);
    expect(mapGetCount).toBe(2);
  });

  it("reports map creation errors without completing the bootstrap", async () => {
    let objectsRequested = false;

    mockApi(({ method, path }) => {
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(session);
      }
      if (method === "GET" && path === "/api/maps/me") {
        return jsonResponse(
          { error: { code: "MAP_NOT_FOUND", message: "Map not found" } },
          404,
        );
      }
      if (method === "POST" && path === "/api/maps") {
        return jsonResponse(
          { error: { code: "INTERNAL_ERROR", message: "Internal server error" } },
          500,
        );
      }
      if (method === "GET" && path === "/api/maps/me/objects") {
        objectsRequested = true;
        return jsonResponse([]);
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "Not found" } }, 404);
    });

    const result = await store.dispatch(bootstrapWorkspace());

    expect(bootstrapWorkspace.rejected.match(result)).toBe(true);
    if (bootstrapWorkspace.rejected.match(result)) {
      expect(result.payload?.stage).toBe("map");
      expect(result.payload?.error.status).toBe(500);
    }
    expect(objectsRequested).toBe(false);
  });

  it("rejects bootstrap when there is no session", async () => {
    mockApi(({ method, path }) => {
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(null);
      }
      return jsonResponse({ error: { code: "UNAUTHORIZED", message: "Authentication required" } }, 401);
    });

    const result = await store.dispatch(bootstrapWorkspace());

    expect(bootstrapWorkspace.rejected.match(result)).toBe(true);
    if (bootstrapWorkspace.rejected.match(result)) {
      expect(result.payload?.stage).toBe("session");
      expect(result.payload?.error.status).toBe(401);
    }
  });
});

describe("API error normalization", () => {
  it("normalizes Better Auth errors", async () => {
    mockApi(() =>
      jsonResponse(
        { message: "Invalid email or password", code: "INVALID_EMAIL_OR_PASSWORD" },
        401,
      ),
    );

    const result = await store.dispatch(
      authApi.endpoints.signIn.initiate({
        email: "user@example.com",
        password: "wrong-password",
      }),
    );

    expect(result.error).toEqual({
      status: 401,
      code: "INVALID_EMAIL_OR_PASSWORD",
      message: "Invalid email or password",
    });
  });

  it("normalizes Backend API errors with details", async () => {
    mockApi(() =>
      jsonResponse(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid map object data",
            details: { issues: [{ path: "geometry.type", message: "Invalid type" }] },
          },
        },
        400,
      ),
    );

    const result = await store.dispatch(
      authApi.endpoints.signUp.initiate({
        email: "user@example.com",
        password: "password1234",
      }),
    );

    expect(result.error).toEqual({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid map object data",
      details: { issues: [{ path: "geometry.type", message: "Invalid type" }] },
    });
  });
});
