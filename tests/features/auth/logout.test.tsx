import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { store } from "../../../src/app/store/store";
import { baseApi } from "../../../src/shared/api/base-api";
import { useLogout } from "../../../src/features/auth/model/use-logout";
import {
  resetEditor,
  setActiveTool,
  setSelectedObjectId,
} from "../../../src/features/drawing-tools";
import {
  resetSyncState,
  setObjectSyncState,
} from "../../../src/features/map-objects";
import {
  resetUi,
  setDeleteDialogOpen,
  setUserMenuOpen,
} from "../../../src/app/store/ui-slice";
import { jsonResponse, mockFetch } from "../../helpers/mock-fetch";

function LogoutHarness() {
  const { logout, isLoading, error } = useLogout();

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          void logout();
        }}
        disabled={isLoading}
      >
        Logout
      </button>
      {error ? <p role="alert">{error}</p> : null}
    </div>
  );
}

function renderHarness() {
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/map"]}>
        <Routes>
          <Route path="/map" element={<LogoutHarness />} />
          <Route path="/login" element={<div>Login after logout</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
}

beforeEach(() => {
  store.dispatch(baseApi.util.resetApiState());
  store.dispatch(resetEditor());
  store.dispatch(resetSyncState());
  store.dispatch(resetUi());
  store.dispatch(setActiveTool("point"));
  store.dispatch(setSelectedObjectId("object-1"));
  store.dispatch(
    setObjectSyncState({ localId: "object-1", status: "unsaved", errorMessage: null }),
  );
  store.dispatch(setUserMenuOpen(true));
  store.dispatch(setDeleteDialogOpen(true));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("logout", () => {
  it("signs out, clears local state and redirects to /login", async () => {
    const fetchMock = mockFetch(({ method, path }) => {
      if (method === "POST" && path === "/api/auth/sign-out") {
        return jsonResponse({ success: true });
      }
      return jsonResponse(null);
    });

    renderHarness();
    await userEvent.click(screen.getByRole("button", { name: "Logout" }));

    expect(await screen.findByText("Login after logout")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
    expect(store.getState().editor.activeTool).toBe("select");
    expect(store.getState().editor.selectedObjectId).toBeNull();
    expect(Object.keys(store.getState().mapObjectsSync.objects)).toHaveLength(0);
    expect(store.getState().ui.isUserMenuOpen).toBe(false);
    expect(store.getState().ui.isDeleteDialogOpen).toBe(false);
  });

  it("shows an error and keeps state when sign out fails with a server error", async () => {
    mockFetch(() =>
      jsonResponse(
        { error: { code: "INTERNAL_ERROR", message: "Server error" } },
        500,
      ),
    );

    renderHarness();
    await userEvent.click(screen.getByRole("button", { name: "Logout" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Server error");
    expect(store.getState().editor.activeTool).toBe("point");
    expect(screen.queryByText("Login after logout")).not.toBeInTheDocument();
  });
});
