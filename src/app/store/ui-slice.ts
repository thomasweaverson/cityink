import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface UiState {
  isUserMenuOpen: boolean;
  isDeleteDialogOpen: boolean;
  isPropertiesPanelOpen: boolean;
}

const initialState: UiState = {
  isUserMenuOpen: false,
  isDeleteDialogOpen: false,
  isPropertiesPanelOpen: false,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setUserMenuOpen(state, action: PayloadAction<boolean>) {
      state.isUserMenuOpen = action.payload;
    },
    setDeleteDialogOpen(state, action: PayloadAction<boolean>) {
      state.isDeleteDialogOpen = action.payload;
    },
    setPropertiesPanelOpen(state, action: PayloadAction<boolean>) {
      state.isPropertiesPanelOpen = action.payload;
    },
    resetUi() {
      return initialState;
    },
  },
});

export const {
  setUserMenuOpen,
  setDeleteDialogOpen,
  setPropertiesPanelOpen,
  resetUi,
} = uiSlice.actions;

export const uiReducer = uiSlice.reducer;

interface UiRootState {
  ui: UiState;
}

export const selectUiState = (state: UiRootState): UiState => state.ui;

export const selectUserMenuOpen = (state: UiRootState): boolean =>
  state.ui.isUserMenuOpen;

export const selectDeleteDialogOpen = (state: UiRootState): boolean =>
  state.ui.isDeleteDialogOpen;

export const selectPropertiesPanelOpen = (state: UiRootState): boolean =>
  state.ui.isPropertiesPanelOpen;
