import type {
  GeoJsonGeometry,
  GeoJsonLineString,
  GeoJsonPoint,
  GeoJsonPolygon,
  GeoJsonPosition,
} from "../../../entities/map-object";
import { isPlainObject } from "./feature-property-sanitization";

export type SimpleGeoJsonGeometry =
  | GeoJsonPoint
  | GeoJsonLineString
  | GeoJsonPolygon;

function toPosition(value: unknown): GeoJsonPosition | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const longitude: unknown = value[0];
  const latitude: unknown = value[1];

  if (
    typeof longitude !== "number" ||
    typeof latitude !== "number" ||
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    longitude < -180 ||
    longitude > 180 ||
    latitude < -90 ||
    latitude > 90
  ) {
    return null;
  }

  return [longitude, latitude];
}

function toLine(value: unknown): GeoJsonPosition[] | null {
  if (!Array.isArray(value) || value.length < 2) {
    return null;
  }

  const positions: GeoJsonPosition[] = [];

  for (const item of value) {
    const position = toPosition(item);

    if (!position) {
      return null;
    }

    positions.push(position);
  }

  return positions;
}

function toRing(value: unknown): GeoJsonPosition[] | null {
  const positions = toLine(value);

  if (!positions || positions.length < 3) {
    return null;
  }

  const first = positions[0];
  const last = positions[positions.length - 1];

  if (!first || !last) {
    return null;
  }

  if (first[0] !== last[0] || first[1] !== last[1]) {
    positions.push([first[0], first[1]]);
  }

  return positions.length >= 4 ? positions : null;
}

function toPolygon(value: unknown): GeoJsonPosition[][] | null {
  if (!Array.isArray(value) || value.length < 1) {
    return null;
  }

  const rings: GeoJsonPosition[][] = [];

  for (const item of value) {
    const ring = toRing(item);

    if (!ring) {
      return null;
    }

    rings.push(ring);
  }

  return rings;
}

export function normalizeGeometryForBackend(
  geometry: GeoJsonGeometry | unknown,
): SimpleGeoJsonGeometry | null {
  if (!isPlainObject(geometry) || typeof geometry.type !== "string") {
    return null;
  }

  if (geometry.type === "Point") {
    const position = toPosition(geometry.coordinates);
    return position ? { type: "Point", coordinates: position } : null;
  }

  if (geometry.type === "LineString") {
    const coordinates = toLine(geometry.coordinates);
    return coordinates ? { type: "LineString", coordinates } : null;
  }

  if (geometry.type === "Polygon") {
    const coordinates = toPolygon(geometry.coordinates);
    return coordinates ? { type: "Polygon", coordinates } : null;
  }

  return null;
}
