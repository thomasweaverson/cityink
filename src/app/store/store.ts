import { configureStore } from "@reduxjs/toolkit";
import { editorReducer } from "../../features/drawing-tools";
import { syncReducer } from "../../features/map-objects";
import { baseApi } from "../../shared/api/base-api";
import { uiReducer } from "./ui-slice";

export const store = configureStore({
  reducer: {
    [baseApi.reducerPath]: baseApi.reducer,
    editor: editorReducer,
    mapObjectsSync: syncReducer,
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export type AppStore = typeof store;
