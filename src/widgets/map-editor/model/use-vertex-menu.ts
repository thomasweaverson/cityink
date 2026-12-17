import { useCallback, useEffect, useRef, useState } from "react";
import type { ToolId } from "../../../features/drawing-tools";
import {
  SHORT_CLICK_MAX_DURATION_MS,
  SHORT_CLICK_MAX_MOVE_PX,
} from "../lib/pointer-gesture";
import type { TerraDrawController } from "../lib/terra-draw-controller";

export interface VertexMenuState {
  featureId: string;
  coordinateIndex: number;
  lngLat: [number, number];
  canDelete: boolean;
}

interface UseVertexMenuOptions {
  container: HTMLElement | null;
  activeTool: ToolId;
  selectedObjectId: string | null;
  enabled: boolean;
  getController: () => TerraDrawController | null;
}

interface LeftPointerState {
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  moved: boolean;
}

export function useVertexMenu({
  container,
  activeTool,
  selectedObjectId,
  enabled,
  getController,
}: UseVertexMenuOptions): {
  vertexMenu: VertexMenuState | null;
  handleDeleteVertex: () => void;
} {
  const [vertexMenu, setVertexMenu] = useState<VertexMenuState | null>(null);
  const getControllerRef = useRef(getController);

  useEffect(() => {
    getControllerRef.current = getController;
  }, [getController]);

  useEffect(() => {
    if (!container || !enabled || activeTool !== "select" || !selectedObjectId) {
      return;
    }

    let pointerState: LeftPointerState | null = null;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !event.isPrimary) {
        return;
      }

      setVertexMenu(null);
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

      if (event.button !== 0 || state.moved) {
        return;
      }

      if (performance.now() - state.startTime > SHORT_CLICK_MAX_DURATION_MS) {
        return;
      }

      if (!(event.target instanceof Node) || !container.contains(event.target)) {
        return;
      }

      const hit = getControllerRef.current()?.findLineVertexAtClientPoint(
        selectedObjectId,
        event.clientX,
        event.clientY,
      );

      if (!hit) {
        return;
      }

      setVertexMenu({
        featureId: selectedObjectId,
        coordinateIndex: hit.coordinateIndex,
        lngLat: hit.lngLat,
        canDelete: hit.canDelete,
      });
    };

    const handleWindowBlur = () => {
      pointerState = null;
    };

    const handleWindowPointerDown = () => {
      setVertexMenu(null);
    };

    container.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("pointerdown", handleWindowPointerDown);
    window.addEventListener("pointermove", handlePointerMove, true);
    window.addEventListener("pointerup", handlePointerUp, true);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      container.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("pointerdown", handleWindowPointerDown);
      window.removeEventListener("pointermove", handlePointerMove, true);
      window.removeEventListener("pointerup", handlePointerUp, true);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [container, activeTool, selectedObjectId, enabled]);

  const handleDeleteVertex = useCallback(() => {
    if (!vertexMenu) {
      return;
    }

    getControllerRef.current()?.deleteLineStringVertex(
      vertexMenu.featureId,
      vertexMenu.coordinateIndex,
    );
    setVertexMenu(null);
  }, [vertexMenu]);

  const visibleVertexMenu =
    vertexMenu &&
    activeTool === "select" &&
    selectedObjectId === vertexMenu.featureId
      ? vertexMenu
      : null;

  return { vertexMenu: visibleVertexMenu, handleDeleteVertex };
}
