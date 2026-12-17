import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it } from "vitest";
import { store } from "../../src/app/store/store";
import {
  resetEditor,
  setActiveTool,
  setToolSettings,
} from "../../src/features/drawing-tools";
import { ToolSettingsPanel } from "../../src/widgets/tool-settings-panel";

function renderPanel() {
  return render(
    <Provider store={store}>
      <ToolSettingsPanel />
    </Provider>,
  );
}

beforeEach(() => {
  store.dispatch(resetEditor());
});

describe("ToolSettingsPanel", () => {
  it("renders nothing for the select tool", () => {
    renderPanel();

    expect(
      screen.queryByRole("complementary", { name: /tool settings/i }),
    ).not.toBeInTheDocument();
  });

  it("shows point settings with the tool name and updates redux", () => {
    store.dispatch(setActiveTool("point"));
    renderPanel();

    expect(
      screen.getByRole("complementary", { name: "Point tool settings" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Point").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Color")).toHaveValue("#4f46e5");
    expect(screen.getByLabelText("Size")).toHaveValue("5");

    fireEvent.change(screen.getByLabelText("Color"), {
      target: { value: "#ff0000" },
    });
    fireEvent.change(screen.getByLabelText("Size"), {
      target: { value: "9" },
    });

    expect(store.getState().editor.toolSettings.point.color).toBe("#ff0000");
    expect(store.getState().editor.toolSettings.point.width).toBe(9);
    expect(store.getState().editor.toolSettings.linestring.color).toBe(
      "#4f46e5",
    );
  });

  it("keeps last settings per tool and resets the active tool to defaults", () => {
    store.dispatch(setActiveTool("point"));
    store.dispatch(setToolSettings({ tool: "point", patch: { width: 12 } }));
    renderPanel();

    expect(screen.getByLabelText("Size")).toHaveValue("12");

    fireEvent.click(screen.getByRole("button", { name: "Reset to defaults" }));

    expect(store.getState().editor.toolSettings.point.width).toBe(5);
    expect(screen.getByLabelText("Size")).toHaveValue("5");
  });

  it("shows only marker icon settings for the marker tool", () => {
    store.dispatch(setActiveTool("marker"));
    renderPanel();

    expect(screen.getByText("Marker")).toBeInTheDocument();
    expect(screen.queryByLabelText("Color")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Star marker icon" }));

    expect(store.getState().editor.toolSettings.marker.markerIcon).toBe("star");
  });
});
