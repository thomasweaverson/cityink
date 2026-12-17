import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  DEFAULT_MARKER_ICON_ID,
  type MarkerIconId,
} from "../../marker-icons";
import { DEFAULT_TOOL_ID, type ToolId } from "./tools";

export interface DrawingSettings {
  color: string;
  width: number;
  opacity: number;
  fillColor: string;
  fillOpacity: number;
  markerIcon: MarkerIconId;
}

export type ToolSettingsMap = Readonly<Record<ToolId, DrawingSettings>>;

export interface EditorState {
  activeTool: ToolId;
  selectedObjectId: string | null;
  isDrawing: boolean;
  toolSettings: Record<ToolId, DrawingSettings>;
}

const BASE_DRAWING_SETTINGS: DrawingSettings = {
  color: "#4f46e5",
  width: 3,
  opacity: 1,
  fillColor: "#6366f1",
  fillOpacity: 0.2,
  markerIcon: DEFAULT_MARKER_ICON_ID,
};

const POINT_DRAWING_SETTINGS: DrawingSettings = {
  ...BASE_DRAWING_SETTINGS,
  width: 5,
};

export function getDefaultDrawingSettings(tool: ToolId): DrawingSettings {
  return tool === "point"
    ? { ...POINT_DRAWING_SETTINGS }
    : { ...BASE_DRAWING_SETTINGS };
}

function createDefaultToolSettings(): Record<ToolId, DrawingSettings> {
  return {
    select: getDefaultDrawingSettings("select"),
    point: getDefaultDrawingSettings("point"),
    marker: getDefaultDrawingSettings("marker"),
    linestring: getDefaultDrawingSettings("linestring"),
    polygon: getDefaultDrawingSettings("polygon"),
    rectangle: getDefaultDrawingSettings("rectangle"),
    "angled-rectangle": getDefaultDrawingSettings("angled-rectangle"),
    circle: getDefaultDrawingSettings("circle"),
    ellipse: getDefaultDrawingSettings("ellipse"),
  };
}

const initialState: EditorState = {
  activeTool: DEFAULT_TOOL_ID,
  selectedObjectId: null,
  isDrawing: false,
  toolSettings: createDefaultToolSettings(),
};

const editorSlice = createSlice({
  name: "editor",
  initialState,
  reducers: {
    setActiveTool(state, action: PayloadAction<ToolId>) {
      state.activeTool = action.payload;
      state.isDrawing = action.payload !== "select";
    },
    setSelectedObjectId(state, action: PayloadAction<string | null>) {
      state.selectedObjectId = action.payload;
    },
    setIsDrawing(state, action: PayloadAction<boolean>) {
      state.isDrawing = action.payload;
    },
    setToolSettings(
      state,
      action: PayloadAction<{
        tool: ToolId;
        patch: Partial<DrawingSettings>;
      }>,
    ) {
      const { tool, patch } = action.payload;
      state.toolSettings[tool] = { ...state.toolSettings[tool], ...patch };
    },
    resetToolSettings(state, action: PayloadAction<ToolId>) {
      state.toolSettings[action.payload] = getDefaultDrawingSettings(
        action.payload,
      );
    },
    resetEditor() {
      return initialState;
    },
  },
});

export const {
  setActiveTool,
  setSelectedObjectId,
  setIsDrawing,
  setToolSettings,
  resetToolSettings,
  resetEditor,
} = editorSlice.actions;

export const editorReducer = editorSlice.reducer;

interface EditorRootState {
  editor: EditorState;
}

export const selectEditorState = (state: EditorRootState): EditorState =>
  state.editor;

export const selectActiveTool = (state: EditorRootState): ToolId =>
  state.editor.activeTool;

export const selectSelectedObjectId = (state: EditorRootState): string | null =>
  state.editor.selectedObjectId;

export const selectIsDrawing = (state: EditorRootState): boolean =>
  state.editor.isDrawing;

export const selectToolSettings = (
  state: EditorRootState,
): ToolSettingsMap => state.editor.toolSettings;

export const selectActiveToolSettings = (
  state: EditorRootState,
): DrawingSettings => state.editor.toolSettings[state.editor.activeTool];
