import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { store } from "../../src/app/store/store";
import { resetUi } from "../../src/app/store/ui-slice";
import type { GeoJsonFeature } from "../../src/entities/map-object";
import { baseApi } from "../../src/shared/api/base-api";
import { MapPage } from "../../src/pages/map-page/map-page";
import { jsonResponse, mockFetch } from "../helpers/mock-fetch";

vi.mock("../../src/widgets/map-editor", () => ({
  MapEditor: ({
    mapName,
    userEmail,
    initialObjects,
  }: {
    mapName: string;
    userEmail: string;
    initialObjects: GeoJsonFeature[];
  }) => (
    <div data-testid="map-editor">
      {mapName}|{initialObjects.length}|{userEmail}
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

function renderMapPage() {
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/map"]}>
        <Routes>
          <Route path="/map" element={<MapPage />} />
          <Route path="/login" element={<div>Login page</div>} />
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
      "My World Map|1|user@example.com",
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
      "My World Map|0|user@example.com",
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
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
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
            },
          }}
          onStyleChange={onStyleChange}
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

  it("shows fill controls for polygons and confirm deletion via dialog", async () => {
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
            },
          }}
          onStyleChange={onStyleChange}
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
    let dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Delete object?")).toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Delete object" }));
    dialog = screen.getByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows only a hint for markers without non-working style fields", async () => {
    const { ObjectPropertiesPanel } = await import(
      "../../src/widgets/object-properties-panel"
    );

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
            },
          }}
          onStyleChange={vi.fn()}
          onDelete={vi.fn()}
        />
      </Provider>,
    );

    expect(screen.getByText(/default icon/i)).toBeInTheDocument();
    expect(screen.queryByLabelText("Color")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Opacity")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete object" })).toBeInTheDocument();
  });
});
