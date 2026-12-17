import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it } from "vitest";
import { store } from "../../src/app/store/store";
import {
  resetEditor,
  setActiveTool,
} from "../../src/features/drawing-tools";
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

describe("MapToolbar marker icon palette", () => {
  it("shows the icon palette only while the marker tool is active", () => {
    renderToolbar();

    expect(
      screen.queryByLabelText("Marker icon selection"),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Marker: Place a marker" }),
    );

    expect(screen.getByLabelText("Marker icon selection")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Map pin marker icon" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("updates the drawing marker icon setting", () => {
    store.dispatch(setActiveTool("marker"));
    renderToolbar();

    const starButton = screen.getByRole("button", {
      name: "Star marker icon",
    });
    expect(starButton).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(starButton);

    expect(starButton).toHaveAttribute("aria-pressed", "true");
    expect(store.getState().editor.drawingSettings.markerIcon).toBe("star");
  });
});
