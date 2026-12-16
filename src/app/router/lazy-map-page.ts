import { lazy } from "react";

export const MapPage = lazy(() =>
  import("../../pages/map-page/map-page").then((module) => ({
    default: module.MapPage,
  })),
);
