import { describe, expect, it } from "vitest";
import { getApiErrorUserMessage } from "../../../src/shared/api/api-error-user-message";

describe("getApiErrorUserMessage", () => {
  it("explains backend or database unavailability for 5xx responses", () => {
    expect(
      getApiErrorUserMessage({
        status: 500,
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      }),
    ).toBe(
      "The server encountered an error. The backend or database may be unavailable. Please try again later.",
    );

    expect(
      getApiErrorUserMessage({
        status: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Server or database is unavailable",
      }),
    ).toBe(
      "The server encountered an error. The backend or database may be unavailable. Please try again later.",
    );
  });

  it("explains network and timeout failures", () => {
    expect(
      getApiErrorUserMessage({
        status: 0,
        code: "NETWORK_ERROR",
        message: "Unable to reach the server.",
      }),
    ).toBe(
      "Unable to reach the server. Make sure the backend is running and check your connection.",
    );

    expect(
      getApiErrorUserMessage({
        status: 0,
        code: "TIMEOUT_ERROR",
        message: "Timeout",
      }),
    ).toBe("The server did not respond in time. Please try again.");
  });

  it("maps common auth and request limit error codes", () => {
    expect(
      getApiErrorUserMessage({
        status: 403,
        code: "INVALID_ORIGIN",
        message: "Invalid origin",
      }),
    ).toBe(
      "This website address is not allowed to use authentication. Check FRONTEND_URL in the backend configuration.",
    );

    expect(
      getApiErrorUserMessage({
        status: 413,
        code: "PAYLOAD_TOO_LARGE",
        message: "Request body is too large",
      }),
    ).toBe(
      "The request is too large to save. Reduce the object size or properties and try again.",
    );

    expect(
      getApiErrorUserMessage({
        status: 415,
        code: "UNSUPPORTED_MEDIA_TYPE",
        message: "Unsupported content type",
      }),
    ).toBe("The server does not support this request format.");

    expect(
      getApiErrorUserMessage({
        status: 429,
        code: "TOO_MANY_REQUESTS",
        message: "Too many requests",
      }),
    ).toBe("Too many requests. Please wait a minute and try again.");
  });

  it("formats validation issues and limits their number", () => {
    expect(
      getApiErrorUserMessage({
        status: 400,
        code: "VALIDATION_ERROR",
        message: "Invalid map object data",
        details: {
          issues: [
            {
              path: "geometry.coordinates.0",
              message: "Longitude must be between -180 and 180",
            },
            {
              path: "geometry.coordinates.0",
              message: "Longitude must be between -180 and 180",
            },
          ],
        },
      }),
    ).toBe(
      "Invalid map object data: Longitude must be between -180 and 180",
    );

    expect(
      getApiErrorUserMessage({
        status: 400,
        code: "VALIDATION_ERROR",
        message: "Invalid map object data",
        details: {
          issues: [
            { path: "a", message: "First issue" },
            { path: "b", message: "Second issue" },
            { path: "c", message: "Third issue" },
            { path: "d", message: "Fourth issue" },
          ],
        },
      }),
    ).toBe(
      "Invalid map object data: First issue; Second issue; Third issue; and 1 more",
    );
  });

  it("maps resource and authentication codes", () => {
    expect(
      getApiErrorUserMessage({
        status: 401,
        code: "UNAUTHORIZED",
        message: "Authentication required",
      }),
    ).toBe("Your session has expired. Please sign in again.");

    expect(
      getApiErrorUserMessage({
        status: 404,
        code: "MAP_NOT_FOUND",
        message: "Map not found",
      }),
    ).toBe("Your map could not be found.");

    expect(
      getApiErrorUserMessage({
        status: 404,
        code: "OBJECT_NOT_FOUND",
        message: "Object not found",
      }),
    ).toBe("This map object no longer exists.");

    expect(
      getApiErrorUserMessage({
        status: 409,
        code: "MAP_ALREADY_EXISTS",
        message: "Map already exists for this user",
      }),
    ).toBe("A map already exists for this account.");
  });
});
