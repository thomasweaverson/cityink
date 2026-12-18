import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GeoJsonFeature, MapObjectWriteInput } from "../../src/entities/map-object";
import { store } from "../../src/app/store/store";
import { resetEditor } from "../../src/features/drawing-tools";
import { ThemeProvider } from "../../src/features/theme";
import { baseApi } from "../../src/shared/api/base-api";
import { MapEditor } from "../../src/widgets/map-editor";
import { jsonResponse, mockFetch } from "../helpers/mock-fetch";

interface FakeFeature {
  type: "Feature";
  id: string;
  geometry: {
    type: "Point" | "LineString" | "Polygon";
    coordinates: unknown;
  };
  properties: Record<string, unknown>;
}

interface FakeControllerOptions {
  map: unknown;
  markerUrl: string;
  getDefaultProperties: (
    mode: string,
  ) => Record<string, string | number | boolean | null>;
  onSelect?: (id: string | null) => void;
  onFinish?: (
    id: string,
    feature: FakeFeature,
    context: { mode: string; action: string },
  ) => void;
  onChange?: (
    ids: string[],
    features: FakeFeature[],
    type: string,
    context?: { origin?: string; target?: string },
  ) => void;
}

interface FakeController {
  options: FakeControllerOptions;
  features: Map<string, FakeFeature>;
  mode: string;
}

const mockState = vi.hoisted(() => ({
  fakeMap: {},
  instances: [] as FakeController[],
}));

vi.mock("../../src/widgets/map-editor/model/use-map-instance", () => ({
  useMapInstance: () => ({
    containerRef: { current: null },
    map: mockState.fakeMap,
    isLoaded: true,
    error: null,
  }),
}));

vi.mock("../../src/widgets/map-editor/lib/terra-draw-controller", () => ({
  TerraDrawController: class implements FakeController {
    options: FakeControllerOptions;
    features = new Map<string, FakeFeature>();
    mode = "select";

    constructor(options: FakeControllerOptions) {
      this.options = options;
      mockState.instances.push(this);
    }

    start(mode: string): void {
      this.mode = mode;
    }

    stop(): void {
      this.mode = "stopped";
    }

    setMode(mode: string): void {
      this.mode = mode;
    }

    addFeatures(features: FakeFeature[]): {
      addedIds: string[];
      rejectedIds: string[];
    } {
      const addedIds: string[] = [];

      for (const feature of features) {
        this.features.set(String(feature.id), feature);
        addedIds.push(String(feature.id));
      }

      return { addedIds, rejectedIds: [] };
    }

    getFeature(id: string): FakeFeature | undefined {
      return this.features.get(id);
    }

    removeFeatures(ids: string[]): void {
      for (const id of ids) {
        this.features.delete(id);
      }
    }

    updateFeatureProperties(
      id: string,
      properties: Record<string, string | number | boolean | null | undefined>,
    ): void {
      const feature = this.features.get(id);

      if (feature) {
        this.features.set(id, {
          ...feature,
          properties: { ...feature.properties, ...properties },
        });
      }
    }
  },
}));

function renderEditor(initialObjects: GeoJsonFeature[]) {
  return render(
    <ThemeProvider>
      <Provider store={store}>
        <MemoryRouter>
          <MapEditor
            userId="user-1"
            userEmail="user@example.com"
            initialObjects={initialObjects}
            onSignOut={vi.fn()}
            isSigningOut={false}
          />
        </MemoryRouter>
      </Provider>
    </ThemeProvider>,
  );
}

const loadedPoint: GeoJsonFeature = {
  type: "Feature",
  id: "server-1",
  geometry: { type: "Point", coordinates: [13.405, 52.52] },
  properties: { mode: "point", color: "#123456", width: 7, opacity: 0.8 },
};

const unsupportedMultiPoint: GeoJsonFeature = {
  type: "Feature",
  id: "multi-1",
  geometry: { type: "MultiPoint", coordinates: [[1, 2], [3, 4]] },
  properties: {},
};

beforeEach(() => {
  vi.useFakeTimers();
  mockState.instances.length = 0;
  store.dispatch(baseApi.util.resetApiState());
  store.dispatch(resetEditor());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("MapEditor Terra Draw integration", () => {
  it("restores loaded backend objects with their ids, modes and skips Multi* geometries", () => {
    renderEditor([loadedPoint, unsupportedMultiPoint]);

    expect(mockState.instances).toHaveLength(1);
    const controller = mockState.instances[0];

    expect(controller?.mode).toBe("select");
    expect(controller?.features.get("server-1")).toEqual({
      type: "Feature",
      id: "server-1",
      geometry: loadedPoint.geometry,
      properties: loadedPoint.properties,
    });
    expect(screen.getByText("Saved · 1 unsupported hidden")).toBeInTheDocument();
  });

  it("edits style of a loaded object and saves PATCH using the backend id", async () => {
    const fetchMock = mockFetch(({ method, path, body }) => {
      if (method === "PATCH" && path === "/api/maps/me/objects/server-1") {
        const input = body as MapObjectWriteInput;
        return jsonResponse({
          type: "Feature",
          id: "server-1",
          geometry: input.geometry,
          properties: input.properties,
        });
      }
      return jsonResponse(null);
    });

    renderEditor([loadedPoint]);
    const controller = mockState.instances[0];

    act(() => {
      controller?.options.onSelect?.("server-1");
    });

    expect(screen.getByText("Point", { selector: "h2" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Color"), {
      target: { value: "#ff0000" },
    });

    expect(controller?.features.get("server-1")?.properties.color).toBe("#ff0000");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const patchCall = fetchMock.mock.calls.find(([input]) => {
      const request = input instanceof Request ? input : new Request(input);
      return request.method === "PATCH" && request.url.endsWith("/objects/server-1");
    });
    expect(patchCall).toBeDefined();

    if (patchCall) {
      const request = patchCall[0];
      if (request instanceof Request) {
        const body = (await request.clone().json()) as MapObjectWriteInput;
        expect(body.properties.color).toBe("#ff0000");
        expect(body.properties.mode).toBe("point");
      }
    }
  });

  it("edits the icon of a legacy marker and patches markerIcon", async () => {
    const loadedMarker: GeoJsonFeature = {
      type: "Feature",
      id: "marker-1",
      geometry: { type: "Point", coordinates: [2.3522, 48.8566] },
      properties: { mode: "marker", marker: true },
    };
    const fetchMock = mockFetch(({ method, path, body }) => {
      if (method === "PATCH" && path === "/api/maps/me/objects/marker-1") {
        const input = body as MapObjectWriteInput;
        return jsonResponse({
          type: "Feature",
          id: "marker-1",
          geometry: input.geometry,
          properties: input.properties,
        });
      }
      return jsonResponse(null);
    });

    renderEditor([loadedMarker]);
    const controller = mockState.instances[0];

    act(() => {
      controller?.options.onSelect?.("marker-1");
    });

    expect(screen.getByText("Marker", { selector: "h2" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Map pin marker icon" }),
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(
      screen.getByRole("button", { name: "Star marker icon" }),
    );

    expect(controller?.features.get("marker-1")?.properties.markerIcon).toBe(
      "star",
    );
    expect(
      screen.getByRole("button", { name: "Star marker icon" }),
    ).toHaveAttribute("aria-pressed", "true");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const patchCall = fetchMock.mock.calls.find(([input]) => {
      const request = input instanceof Request ? input : new Request(input);
      return (
        request.method === "PATCH" &&
        request.url.endsWith("/objects/marker-1")
      );
    });
    expect(patchCall).toBeDefined();

    if (patchCall) {
      const request = patchCall[0];
      if (request instanceof Request) {
        const body = (await request.clone().json()) as MapObjectWriteInput;
        expect(body.properties).toEqual({
          mode: "marker",
          marker: true,
          markerIcon: "star",
        });
      }
    }
  });

  it("shows a server error banner with the reason and retries saving", async () => {
    let patchCalls = 0;
    const fetchMock = mockFetch(({ method, path, body }) => {
      if (method === "PATCH" && path === "/api/maps/me/objects/server-1") {
        patchCalls += 1;

        if (patchCalls === 1) {
          return jsonResponse(
            {
              error: {
                code: "INTERNAL_ERROR",
                message: "Internal server error",
              },
            },
            500,
          );
        }

        const input = body as MapObjectWriteInput;
        return jsonResponse({
          type: "Feature",
          id: "server-1",
          geometry: input.geometry,
          properties: input.properties,
        });
      }

      return jsonResponse(null);
    });

    renderEditor([loadedPoint]);
    const controller = mockState.instances[0];

    act(() => {
      controller?.options.onSelect?.("server-1");
    });

    fireEvent.change(screen.getByLabelText("Color"), {
      target: { value: "#ff0000" },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The server encountered an error. The backend or database may be unavailable. Please try again later.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Saved")).toBeInTheDocument();
    expect(patchCalls).toBe(2);

    const patchRequests = fetchMock.mock.calls.filter(([input]) => {
      const request = input instanceof Request ? input : new Request(input);
      return request.method === "PATCH" && request.url.endsWith("/objects/server-1");
    });
    expect(patchRequests).toHaveLength(2);
  });

  it("shows validation issue details in the sync error banner", async () => {
    mockFetch(({ method, path }) => {
      if (method === "PATCH" && path === "/api/maps/me/objects/server-1") {
        return jsonResponse(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Invalid map object data",
              details: {
                issues: [
                  {
                    path: "geometry.coordinates.0",
                    message: "Longitude must be between -180 and 180",
                  },
                ],
              },
            },
          },
          400,
        );
      }

      return jsonResponse(null);
    });

    renderEditor([loadedPoint]);
    const controller = mockState.instances[0];

    act(() => {
      controller?.options.onSelect?.("server-1");
    });

    fireEvent.change(screen.getByLabelText("Color"), {
      target: { value: "#ff0000" },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Invalid map object data: Longitude must be between -180 and 180",
    );
  });

  it("maps the local Terra Draw id to the server id after creation and uses it for PATCH", async () => {
    let createdId: string | null = null;
    const fetchMock = mockFetch(({ method, path, body }) => {
      if (method === "POST" && path === "/api/maps/me/objects") {
        const input = body as MapObjectWriteInput;
        createdId = "server-9";
        return jsonResponse(
          {
            type: "Feature",
            id: createdId,
            geometry: input.geometry,
            properties: input.properties,
          },
          201,
        );
      }
      if (method === "PATCH" && path === "/api/maps/me/objects/server-9") {
        const input = body as MapObjectWriteInput;
        return jsonResponse({
          type: "Feature",
          id: "server-9",
          geometry: input.geometry,
          properties: input.properties,
        });
      }
      return jsonResponse(null);
    });

    renderEditor([]);
    const controller = mockState.instances[0];
    const localFeature: FakeFeature = {
      type: "Feature",
      id: "local-1",
      geometry: { type: "Point", coordinates: [1, 2] },
      properties: { mode: "point", color: "#4f46e5", width: 5, opacity: 1 },
    };
    controller?.features.set("local-1", localFeature);

    act(() => {
      controller?.options.onFinish?.("local-1", localFeature, {
        mode: "point",
        action: "draw",
      });
    });

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(createdId).toBe("server-9");

    const movedFeature: FakeFeature = {
      ...localFeature,
      geometry: { type: "Point", coordinates: [3, 4] },
    };
    controller?.features.set("local-1", movedFeature);

    act(() => {
      controller?.options.onChange?.(["local-1"], [movedFeature], "update");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const patchCall = fetchMock.mock.calls.find(([input]) => {
      const request = input instanceof Request ? input : new Request(input);
      return request.method === "PATCH" && request.url.endsWith("/api/maps/me/objects/server-9");
    });
    expect(patchCall).toBeDefined();

    if (patchCall) {
      const request = patchCall[0];
      if (request instanceof Request) {
        const body = (await request.clone().json()) as MapObjectWriteInput;
        expect(body.geometry).toEqual({ type: "Point", coordinates: [3, 4] });
      }
    }
  });
});
