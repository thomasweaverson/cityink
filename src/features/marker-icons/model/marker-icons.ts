import {
  Bird,
  Camera,
  Check,
  Flag,
  Home,
  Landmark,
  MapPin,
  PawPrint,
  Pin,
  Plus,
  Star,
  Tent,
  Trees,
  Utensils,
  type LucideIcon,
} from "lucide-react";

export const MARKER_ICON_IDS = [
  "map-pin",
  "pin",
  "plus",
  "check",
  "star",
  "flag",
  "landmark",
  "camera",
  "utensils",
  "tent",
  "paw-print",
  "bird",
  "trees",
  "home",
] as const;

export type MarkerIconId = (typeof MARKER_ICON_IDS)[number];

export interface MarkerIconDefinition {
  id: MarkerIconId;
  label: string;
  Icon: LucideIcon;
}

export const DEFAULT_MARKER_ICON_ID: MarkerIconId = "map-pin";

const DEFAULT_MARKER_ICON_DEFINITION: MarkerIconDefinition = {
  id: "map-pin",
  label: "Map pin",
  Icon: MapPin,
};

export const MARKER_ICON_DEFINITIONS: readonly MarkerIconDefinition[] = [
  DEFAULT_MARKER_ICON_DEFINITION,
  { id: "pin", label: "Pin", Icon: Pin },
  { id: "plus", label: "Plus", Icon: Plus },
  { id: "check", label: "Check", Icon: Check },
  { id: "star", label: "Star", Icon: Star },
  { id: "flag", label: "Flag", Icon: Flag },
  { id: "landmark", label: "Landmark", Icon: Landmark },
  { id: "camera", label: "Camera", Icon: Camera },
  { id: "utensils", label: "Utensils", Icon: Utensils },
  { id: "tent", label: "Tent", Icon: Tent },
  { id: "paw-print", label: "Paw print", Icon: PawPrint },
  { id: "bird", label: "Bird", Icon: Bird },
  { id: "trees", label: "Trees", Icon: Trees },
  { id: "home", label: "Home", Icon: Home },
];

const MARKER_ICON_ID_SET = new Set<string>(MARKER_ICON_IDS);

const MARKER_ICON_DEFINITION_MAP = new Map<MarkerIconId, MarkerIconDefinition>(
  MARKER_ICON_DEFINITIONS.map((definition) => [definition.id, definition]),
);

export function isMarkerIconId(value: unknown): value is MarkerIconId {
  return typeof value === "string" && MARKER_ICON_ID_SET.has(value);
}

export function readMarkerIconId(value: unknown): MarkerIconId {
  return isMarkerIconId(value) ? value : DEFAULT_MARKER_ICON_ID;
}

export function getMarkerIconDefinition(
  id: MarkerIconId,
): MarkerIconDefinition {
  return (
    MARKER_ICON_DEFINITION_MAP.get(id) ?? DEFAULT_MARKER_ICON_DEFINITION
  );
}
