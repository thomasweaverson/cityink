import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface UiState {
  isPropertiesPanelOpen: boolean;
}

const initialState: UiState = {
  isPropertiesPanelOpen: false,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setPropertiesPanelOpen(state, action: PayloadAction<boolean>) {
      state.isPropertiesPanelOpen = action.payload;
    },
    resetUi() {
      return initialState;
    },
  },
});

export const { setPropertiesPanelOpen, resetUi } = uiSlice.actions;

export const uiReducer = uiSlice.reducer;

interface UiRootState {
  ui: UiState;
}

export const selectUiState = (state: UiRootState): UiState => state.ui;

export const selectPropertiesPanelOpen = (state: UiRootState): boolean =>
  state.ui.isPropertiesPanelOpen;
