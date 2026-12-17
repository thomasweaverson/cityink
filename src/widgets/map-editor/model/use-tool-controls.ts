import { useEffect, useRef } from "react";
import {
  getToolControlBindings,
  type ToolControlAction,
  type ToolControlBinding,
  type ToolId,
} from "../../../features/drawing-tools";
import {
  SHORT_CLICK_MAX_DURATION_MS,
  SHORT_CLICK_MAX_MOVE_PX,
} from "../lib/pointer-gesture";

interface UseToolControlsOptions {
  container: HTMLElement | null;
  activeTool: ToolId;
  enabled: boolean;
  onAction: (action: ToolControlAction) => void;
}

interface RightPointerState {
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  moved: boolean;
}

const NON_TEXT_INPUT_TYPES = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.isContentEditable) {
    return true;
  }

  if (target instanceof HTMLInputElement) {
    return !NON_TEXT_INPUT_TYPES.has(target.type);
  }

  return target.tagName === "TEXTAREA" || target.tagName === "SELECT";
}

function findKeyBinding(
  bindings: readonly ToolControlBinding[],
  key: string,
): ToolControlBinding | undefined {
  return bindings.find(
    (binding) => binding.trigger.type === "key" && binding.trigger.key === key,
  );
}

function findShortRightClickBinding(
  bindings: readonly ToolControlBinding[],
): ToolControlBinding | undefined {
  return bindings.find(
    (binding) =>
      binding.trigger.type === "pointer" &&
      binding.trigger.button === "right" &&
      binding.trigger.gesture === "short-click",
  );
}

export function useToolControls({
  container,
  activeTool,
  enabled,
  onAction,
}: UseToolControlsOptions): void {
  const onActionRef = useRef(onAction);

  useEffect(() => {
    onActionRef.current = onAction;
  }, [onAction]);

  useEffect(() => {
    if (!container || !enabled) {
      return;
    }

    const bindings = getToolControlBindings(activeTool);
    let pointerState: RightPointerState | null = null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) {
        return;
      }

      if (isEditableTarget(event.target)) {
        return;
      }

      const binding = findKeyBinding(bindings, event.key);

      if (!binding) {
        return;
      }

      event.preventDefault();
      onActionRef.current(binding.action);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 2 || !event.isPrimary) {
        return;
      }

      if (!findShortRightClickBinding(bindings)) {
        return;
      }

      pointerState = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startTime: performance.now(),
        moved: false,
      };
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!pointerState || event.pointerId !== pointerState.pointerId) {
        return;
      }

      const dx = event.clientX - pointerState.startX;
      const dy = event.clientY - pointerState.startY;

      if (Math.hypot(dx, dy) > SHORT_CLICK_MAX_MOVE_PX) {
        pointerState.moved = true;
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!pointerState || event.pointerId !== pointerState.pointerId) {
        return;
      }

      const state = pointerState;
      pointerState = null;

      if (event.button !== 2 || state.moved) {
        return;
      }

      if (performance.now() - state.startTime > SHORT_CLICK_MAX_DURATION_MS) {
        return;
      }

      const binding = findShortRightClickBinding(bindings);

      if (!binding) {
        return;
      }

      onActionRef.current(binding.action);
    };

    const handleWindowBlur = () => {
      pointerState = null;
    };

    window.addEventListener("keydown", handleKeyDown);
    container.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("pointermove", handlePointerMove, true);
    window.addEventListener("pointerup", handlePointerUp, true);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      container.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("pointermove", handlePointerMove, true);
      window.removeEventListener("pointerup", handlePointerUp, true);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [container, activeTool, enabled]);
}
