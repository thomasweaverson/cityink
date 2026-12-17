import type { JsonObject, JsonValue } from "../../../entities/map-object";
import { isToolId } from "../../drawing-tools";
import { isMarkerIconId } from "../../marker-icons";
import {
  FORBIDDEN_KEYS,
  INTERNAL_PROPERTY_KEYS,
} from "./internal-property-keys";

export function isPlainObject(
  value: unknown,
): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function sanitizeJsonValue(value: unknown, depth: number): JsonValue | undefined {
  if (depth > 10) {
    return undefined;
  }

  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }

  if (Array.isArray(value)) {
    const result: JsonValue[] = [];

    for (const item of value) {
      const sanitized = sanitizeJsonValue(item, depth + 1);
      result.push(sanitized === undefined ? null : sanitized);
    }

    return result;
  }

  if (isPlainObject(value)) {
    const result: JsonObject = {};

    for (const [key, item] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key)) {
        continue;
      }

      const sanitized = sanitizeJsonValue(item, depth + 1);

      if (sanitized !== undefined) {
        result[key] = sanitized;
      }
    }

    return result;
  }

  return undefined;
}

export function sanitizeFeatureProperties(
  source: Record<string, unknown>,
): JsonObject {
  const result: JsonObject = {};

  for (const [key, value] of Object.entries(source)) {
    if (INTERNAL_PROPERTY_KEYS.has(key) || FORBIDDEN_KEYS.has(key)) {
      continue;
    }

    if (key === "marker") {
      if (value === true) {
        result.marker = true;
      }
      continue;
    }

    if (key === "mode") {
      if (typeof value === "string" && isToolId(value)) {
        result.mode = value;
      }
      continue;
    }

    if (key === "markerIcon") {
      if (isMarkerIconId(value)) {
        result.markerIcon = value;
      }
      continue;
    }

    const sanitized = sanitizeJsonValue(value, 0);

    if (sanitized !== undefined) {
      result[key] = sanitized;
    }
  }

  const mode = result.mode;

  if (typeof mode === "string" && mode === "marker") {
    result.marker = true;
  }

  return result;
}
