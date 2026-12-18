import type { ToolId } from "./tools";

export type ToolControlTrigger =
  | { type: "key"; key: string }
  | { type: "pointer"; button: "right"; gesture: "short-click" };

export type ToolControlAction =
  | {
      type: "set-active-tool";
      tool: ToolId;
    }
  | { type: "finish-drawing-or-return-to-select" }
  | { type: "dismiss-selection" }
  | { type: "delete-selection" };

export interface ToolControlHint {
  id: string;
  label: string;
  keys?: readonly string[];
  mouseButton?: "left" | "right" | "middle";
}

export interface ToolControlBinding {
  id: string;
  trigger: ToolControlTrigger;
  action: ToolControlAction;
  hint: ToolControlHint;
}

const RETURN_TO_SELECT_ACTION: ToolControlAction = {
  type: "set-active-tool",
  tool: "select",
};

const FINISH_DRAWING_ACTION: ToolControlAction = {
  type: "finish-drawing-or-return-to-select",
};

function createDismissControls(
  prefix: string,
  action: ToolControlAction,
  label: string,
): readonly ToolControlBinding[] {
  return [
    {
      id: `${prefix}-dismiss-escape`,
      trigger: { type: "key", key: "Escape" },
      action,
      hint: {
        id: "return-to-select-escape",
        label,
        keys: ["Esc"],
      },
    },
    {
      id: `${prefix}-dismiss-right-click`,
      trigger: { type: "pointer", button: "right", gesture: "short-click" },
      action,
      hint: {
        id: "return-to-select-right-click",
        label,
        mouseButton: "right",
      },
    },
  ];
}

function createReturnToSelectControls(
  tool: ToolId,
): readonly ToolControlBinding[] {
  return createDismissControls(tool, RETURN_TO_SELECT_ACTION, "Back to select");
}

const POINT_TOOL_CONTROLS = createReturnToSelectControls("point");
const MARKER_TOOL_CONTROLS = createReturnToSelectControls("marker");
const LINE_TOOL_CONTROLS = createDismissControls(
  "linestring",
  FINISH_DRAWING_ACTION,
  "Finish drawing",
);
const POLYGON_TOOL_CONTROLS = createDismissControls(
  "polygon",
  FINISH_DRAWING_ACTION,
  "Finish drawing",
);
const RECTANGLE_TOOL_CONTROLS = createReturnToSelectControls("rectangle");
const ANGLED_RECTANGLE_TOOL_CONTROLS = createReturnToSelectControls(
  "angled-rectangle",
);
const CIRCLE_TOOL_CONTROLS = createReturnToSelectControls("circle");
const ELLIPSE_TOOL_CONTROLS = createReturnToSelectControls("ellipse");

const SELECT_TOOL_CONTROLS: readonly ToolControlBinding[] = [
  {
    id: "select-dismiss-selection-escape",
    trigger: { type: "key", key: "Escape" },
    action: { type: "dismiss-selection" },
    hint: {
      id: "dismiss-selection-escape",
      label: "Close panel",
      keys: ["Esc"],
    },
  },
  {
    id: "select-dismiss-selection-right-click",
    trigger: { type: "pointer", button: "right", gesture: "short-click" },
    action: { type: "dismiss-selection" },
    hint: {
      id: "dismiss-selection-right-click",
      label: "Close panel",
      mouseButton: "right",
    },
  },
  {
    id: "select-delete-selection-delete",
    trigger: { type: "key", key: "Delete" },
    action: { type: "delete-selection" },
    hint: {
      id: "delete-selection-delete",
      label: "Delete object",
      keys: ["Del"],
    },
  },
];

const TOOL_CONTROLS: Partial<Record<ToolId, readonly ToolControlBinding[]>> = {
  select: SELECT_TOOL_CONTROLS,
  point: POINT_TOOL_CONTROLS,
  marker: MARKER_TOOL_CONTROLS,
  linestring: LINE_TOOL_CONTROLS,
  polygon: POLYGON_TOOL_CONTROLS,
  rectangle: RECTANGLE_TOOL_CONTROLS,
  "angled-rectangle": ANGLED_RECTANGLE_TOOL_CONTROLS,
  circle: CIRCLE_TOOL_CONTROLS,
  ellipse: ELLIPSE_TOOL_CONTROLS,
};

export function getToolControlBindings(
  tool: ToolId,
): readonly ToolControlBinding[] {
  return TOOL_CONTROLS[tool] ?? [];
}

export function getToolControlHints(tool: ToolId): readonly ToolControlHint[] {
  return getToolControlBindings(tool).map((binding) => binding.hint);
}
