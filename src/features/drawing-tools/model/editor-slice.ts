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

export interface EditorState {
  activeTool: ToolId;
  selectedObjectId: string | null;
  isDrawing: boolean;
  drawingSettings: DrawingSettings;
}

const DEFAULT_DRAWING_SETTINGS: DrawingSettings = {
  color: "#4f46e5",
  width: 3,
  opacity: 1,
  fillColor: "#6366f1",
  fillOpacity: 0.2,
  markerIcon: DEFAULT_MARKER_ICON_ID,
};

const initialState: EditorState = {
  activeTool: DEFAULT_TOOL_ID,
  selectedObjectId: null,
  isDrawing: false,
  drawingSettings: DEFAULT_DRAWING_SETTINGS,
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
    setDrawingSettings(
      state,
      action: PayloadAction<Partial<DrawingSettings>>,
    ) {
      state.drawingSettings = { ...state.drawingSettings, ...action.payload };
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
  setDrawingSettings,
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

export const selectDrawingSettings = (state: EditorRootState): DrawingSettings =>
  state.editor.drawingSettings;
