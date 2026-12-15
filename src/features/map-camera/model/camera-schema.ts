import { z } from "zod";
import {
  MAP_MAX_PITCH,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
} from "../../../shared/config/map";

export const mapCameraSchema = z.object({
  center: z.tuple([
    z.number().finite().min(-180).max(180),
    z.number().finite().min(-90).max(90),
  ]),
  zoom: z.number().finite().min(MAP_MIN_ZOOM).max(MAP_MAX_ZOOM),
  bearing: z.number().finite(),
  pitch: z.number().finite().min(0).max(MAP_MAX_PITCH),
});
