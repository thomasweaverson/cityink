import {
  MAP_DEFAULT_BEARING,
  MAP_DEFAULT_CENTER,
  MAP_DEFAULT_PITCH,
  MAP_DEFAULT_ZOOM,
} from "../../../shared/config/map";

export interface MapCameraState {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
}

export const DEFAULT_CAMERA_STATE: MapCameraState = {
  center: MAP_DEFAULT_CENTER,
  zoom: MAP_DEFAULT_ZOOM,
  bearing: MAP_DEFAULT_BEARING,
  pitch: MAP_DEFAULT_PITCH,
};
