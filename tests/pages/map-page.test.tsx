import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { store } from "../../src/app/store/store";
import { resetUi } from "../../src/app/store/ui-slice";
import type { GeoJsonFeature } from "../../src/entities/map-object";
import { readAuthNotice } from "../../src/features/auth";
import { baseApi } from "../../src/shared/api/base-api";
import { MapPage } from "../../src/pages/map-page/map-page";
import { jsonResponse, mockFetch } from "../helpers/mock-fetch";

vi.mock("../../src/widgets/map-editor", () => ({
  MapEditor: ({
    userEmail,
    initialObjects,
  }: {
    userEmail: string;
    initialObjects: GeoJsonFeature[];
  }) => (
    <div data-testid="map-editor">
      {initialObjects.length}|{userEmail}
    </div>
  ),
}));

const session = {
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

const feature: GeoJsonFeature = {
  type: "Feature",
  id: "object-1",
  geometry: { type: "Point", coordinates: [13.405, 52.52] },
  properties: { mode: "point", color: "#4f46e5" },
};

function LoginProbe() {
  const location = useLocation();
  const notice = readAuthNotice(location.state);

  return (
    <div>
      Login page
      {notice ? <span>{notice}</span> : null}
    </div>
  );
}

function renderMapPage() {
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/map"]}>
        <Routes>
          <Route path="/map" element={<MapPage />} />
          <Route path="/login" element={<LoginProbe />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
}

beforeEach(() => {
  store.dispatch(baseApi.util.resetApiState());
  store.dispatch(resetUi());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("MapPage workspace loading", () => {
  it("loads an existing map and passes loaded objects to the editor", async () => {
    const fetchMock = mockFetch(({ method, path }) => {
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(session);
      }
      if (method === "GET" && path === "/api/maps/me") {
        return jsonResponse(map);
      }
      if (method === "GET" && path === "/api/maps/me/objects") {
        return jsonResponse([feature]);
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "Not found" } }, 404);
    });

    renderMapPage();

    expect(await screen.findByTestId("map-editor")).toHaveTextContent(
      "1|user@example.com",
    );
    expect(
      fetchMock.mock.calls.some(([input]) => {
        const request = input instanceof Request ? input : new Request(input);
        return request.method === "POST" && request.url.endsWith("/api/maps");
      }),
    ).toBe(false);
  });

  it("creates a missing map and opens the editor with an empty object list", async () => {
    let createCalls = 0;
    mockFetch(({ method, path }) => {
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
        createCalls += 1;
        return jsonResponse(map, 201);
      }
      if (method === "GET" && path === "/api/maps/me/objects") {
        return jsonResponse([]);
      }
      return jsonResponse({ error: { code: "NOT_FOUND", message: "Not found" } }, 404);
    });

    renderMapPage();

    expect(await screen.findByTestId("map-editor")).toHaveTextContent(
      "0|user@example.com",
    );
    expect(createCalls).toBe(1);
  });

  it("shows a retry state when map creation fails", async () => {
    mockFetch(({ method, path }) => {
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
      return jsonResponse(null, 404);
    });

    renderMapPage();

    expect(
      await screen.findByText("Could not create or load your map"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "The server encountered an error. The backend or database may be unavailable. Please try again later.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("redirects to login with an expired-session notice when the session is unavailable", async () => {
    mockFetch(({ method, path }) => {
      if (method === "GET" && path === "/api/auth/get-session") {
        return jsonResponse(null);
      }
      return jsonResponse(
        { error: { code: "UNAUTHORIZED", message: "Authentication required" } },
        401,
      );
    });

    renderMapPage();

    expect(await screen.findByText("Login page")).toBeInTheDocument();
    expect(
      screen.getByText("Your session has expired. Please sign in again."),
    ).toBeInTheDocument();
  });
});

describe("ObjectPropertiesPanel", () => {
  it("shows point controls and emits style changes", async () => {
    const { ObjectPropertiesPanel } = await import(
      "../../src/widgets/object-properties-panel"
    );
    const onStyleChange = vi.fn();
    const onDelete = vi.fn();

    render(
      <Provider store={store}>
        <ObjectPropertiesPanel
          object={{
            localId: "object-1",
            geometryType: "Point",
            mode: "point",
            style: {
              color: "#4f46e5",
              width: 5,
              opacity: 1,
              fillColor: "#6366f1",
              fillOpacity: 0.2,
              markerIcon: "map-pin",
            },
          }}
          onStyleChange={onStyleChange}
          onReset={vi.fn()}
          onDelete={onDelete}
        />
      </Provider>,
    );

    expect(screen.getByLabelText("Color")).toBeInTheDocument();
    expect(screen.getByLabelText("Size")).toBeInTheDocument();
    expect(screen.getByLabelText("Opacity")).toBeInTheDocument();
    expect(screen.queryByLabelText("Fill color")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Color"), {
      target: { value: "#ff0000" },
    });
    expect(onStyleChange).toHaveBeenCalledWith({ color: "#ff0000" });

    fireEvent.change(screen.getByLabelText("Size"), {
      target: { value: "8" },
    });
    expect(onStyleChange).toHaveBeenCalledWith({ width: 8 });
  });

  it("shows fill controls for polygons and deletes immediately without confirmation", async () => {
    const { ObjectPropertiesPanel } = await import(
      "../../src/widgets/object-properties-panel"
    );
    const onStyleChange = vi.fn();
    const onDelete = vi.fn();

    render(
      <Provider store={store}>
        <ObjectPropertiesPanel
          object={{
            localId: "object-2",
            geometryType: "Polygon",
            mode: "rectangle",
            style: {
              color: "#4f46e5",
              width: 3,
              opacity: 1,
              fillColor: "#6366f1",
              fillOpacity: 0.4,
              markerIcon: "map-pin",
            },
          }}
          onStyleChange={onStyleChange}
          onReset={vi.fn()}
          onDelete={onDelete}
        />
      </Provider>,
    );

    expect(screen.getByText("Rectangle")).toBeInTheDocument();
    expect(screen.getByLabelText("Outline color")).toBeInTheDocument();
    expect(screen.getByLabelText("Outline width")).toBeInTheDocument();
    expect(screen.getByLabelText("Fill color")).toBeInTheDocument();
    expect(screen.getByLabelText("Fill opacity")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Delete object" }));

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows marker icon picker and only icon style field for markers", async () => {
    const { ObjectPropertiesPanel } = await import(
      "../../src/widgets/object-properties-panel"
    );
    const onStyleChange = vi.fn();

    render(
      <Provider store={store}>
        <ObjectPropertiesPanel
          object={{
            localId: "object-3",
            geometryType: "Point",
            mode: "marker",
            style: {
              color: "#4f46e5",
              width: 5,
              opacity: 1,
              fillColor: "#6366f1",
              fillOpacity: 0.2,
              markerIcon: "star",
            },
          }}
          onStyleChange={onStyleChange}
          onReset={vi.fn()}
          onDelete={vi.fn()}
        />
      </Provider>,
    );

    const starButton = screen.getByRole("button", { name: "Star marker icon" });
    expect(starButton).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByLabelText("Color")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Opacity")).not.toBeInTheDocument();
    expect(screen.getByText(/drag the marker/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Home marker icon" }));
    expect(onStyleChange).toHaveBeenCalledWith({ markerIcon: "home" });
    expect(screen.getByRole("button", { name: "Delete object" })).toBeInTheDocument();
  });
});
