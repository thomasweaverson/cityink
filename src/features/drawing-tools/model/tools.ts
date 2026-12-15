export type ToolId =
  | "select"
  | "point"
  | "marker"
  | "linestring"
  | "polyline"
  | "polygon"
  | "rectangle"
  | "angled-rectangle"
  | "circle"
  | "ellipse";

export type ToolKind = "select" | "point" | "marker" | "line" | "polygon";

export interface ToolDefinition {
  id: ToolId;
  label: string;
  description: string;
  kind: ToolKind;
}

export const DEFAULT_TOOL_ID: ToolId = "select";

export const TOOL_DEFINITIONS: readonly ToolDefinition[] = [
  {
    id: "select",
    label: "Select",
    description: "Select and edit objects",
    kind: "select",
  },
  {
    id: "point",
    label: "Point",
    description: "Place a point",
    kind: "point",
  },
  {
    id: "marker",
    label: "Marker",
    description: "Place a marker",
    kind: "marker",
  },
  {
    id: "linestring",
    label: "Line",
    description: "Draw a line",
    kind: "line",
  },
  {
    id: "polyline",
    label: "Polyline",
    description: "Draw a polyline",
    kind: "line",
  },
  {
    id: "polygon",
    label: "Polygon",
    description: "Draw a polygon",
    kind: "polygon",
  },
  {
    id: "rectangle",
    label: "Rectangle",
    description: "Draw a rectangle",
    kind: "polygon",
  },
  {
    id: "angled-rectangle",
    label: "Angled rectangle",
    description: "Draw an angled rectangle",
    kind: "polygon",
  },
  {
    id: "circle",
    label: "Circle",
    description: "Draw a circle",
    kind: "polygon",
  },
  {
    id: "ellipse",
    label: "Ellipse",
    description: "Draw an ellipse",
    kind: "polygon",
  },
];

const TOOL_DEFINITION_MAP = new Map<ToolId, ToolDefinition>(
  TOOL_DEFINITIONS.map((tool) => [tool.id, tool]),
);

export function getToolDefinition(tool: ToolId): ToolDefinition {
  const definition = TOOL_DEFINITION_MAP.get(tool);

  if (!definition) {
    return {
      id: "select",
      label: "Select",
      description: "Select and edit objects",
      kind: "select",
    };
  }

  return definition;
}

export function isToolId(value: unknown): value is ToolId {
  return typeof value === "string" && TOOL_DEFINITION_MAP.has(value as ToolId);
}
