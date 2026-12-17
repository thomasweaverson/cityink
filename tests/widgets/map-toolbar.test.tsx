import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it } from "vitest";
import { store } from "../../src/app/store/store";
import { resetEditor } from "../../src/features/drawing-tools";
import { MapToolbar } from "../../src/widgets/map-toolbar";

function renderToolbar() {
  return render(
    <Provider store={store}>
      <MapToolbar />
    </Provider>,
  );
}

beforeEach(() => {
  store.dispatch(resetEditor());
});

describe("MapToolbar", () => {
  it("activates the selected drawing tool without a separate marker palette", () => {
    renderToolbar();

    fireEvent.click(
      screen.getByRole("button", { name: "Marker: Place a marker" }),
    );

    expect(store.getState().editor.activeTool).toBe("marker");
    expect(
      screen.getByRole("button", { name: "Marker: Place a marker" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByLabelText("Marker icon selection")).not.toBeInTheDocument();
  });
});
