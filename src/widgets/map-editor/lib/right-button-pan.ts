import type { Map as MapLibreMap } from "maplibre-gl";

const RIGHT_MOUSE_BUTTON = 2;
const RIGHT_BUTTON_FLAG = 2;

interface PointerPosition {
  x: number;
  y: number;
}

export function enableRightButtonPan(map: MapLibreMap): () => void {
  const container = map.getCanvasContainer();
  let lastPosition: PointerPosition | null = null;

  function stopDragging() {
    lastPosition = null;
    window.removeEventListener("mousemove", handleMouseMove);
    window.removeEventListener("mouseup", handleMouseUp);
    window.removeEventListener("blur", stopDragging);
  }

  function handleMouseMove(event: MouseEvent) {
    if (!lastPosition) {
      return;
    }

    if ((event.buttons & RIGHT_BUTTON_FLAG) === 0) {
      stopDragging();
      return;
    }

    const dx = event.clientX - lastPosition.x;
    const dy = event.clientY - lastPosition.y;
    lastPosition = { x: event.clientX, y: event.clientY };

    if (dx === 0 && dy === 0) {
      return;
    }

    map.panBy([-dx, -dy], { animate: false });
  }

  function handleMouseUp(event: MouseEvent) {
    if (event.button === RIGHT_MOUSE_BUTTON) {
      stopDragging();
    }
  }

  function handleMouseDown(event: MouseEvent) {
    if (event.button !== RIGHT_MOUSE_BUTTON) {
      return;
    }

    event.preventDefault();
    lastPosition = { x: event.clientX, y: event.clientY };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("blur", stopDragging);
  }

  function handleContextMenu(event: MouseEvent) {
    event.preventDefault();
  }

  container.addEventListener("mousedown", handleMouseDown);
  container.addEventListener("contextmenu", handleContextMenu);

  return () => {
    stopDragging();
    container.removeEventListener("mousedown", handleMouseDown);
    container.removeEventListener("contextmenu", handleContextMenu);
  };
}
