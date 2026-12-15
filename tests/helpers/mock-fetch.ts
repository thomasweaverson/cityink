import { vi } from "vitest";

export interface MockRequest {
  method: string;
  path: string;
  body: unknown;
  credentials: RequestCredentials | undefined;
}

export type MockHandler = (request: MockRequest) => Response | Promise<Response>;

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function mockFetch(handler: MockHandler) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const method = request.method.toUpperCase();
    const text =
      method === "GET" || method === "HEAD" ? "" : await request.clone().text();
    const body: unknown = text.length > 0 ? JSON.parse(text) : undefined;

    return handler({
      method,
      path: new URL(request.url).pathname,
      body,
      credentials: request.credentials,
    });
  });

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
