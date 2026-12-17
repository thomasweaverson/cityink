import { Trash2 } from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useState } from "react";
import type { VertexMenuState } from "../model/use-vertex-menu";
import styles from "./vertex-menu.module.css";

interface VertexMenuProps {
  map: MapLibreMap;
  vertex: VertexMenuState;
  onDelete: () => void;
}

export function VertexMenu({ map, vertex, onDelete }: VertexMenuProps) {
  const [position, setPosition] = useState(() =>
    map.project(vertex.lngLat),
  );

  useEffect(() => {
    const updatePosition = () => {
      setPosition(map.project(vertex.lngLat));
    };

    updatePosition();
    map.on("move", updatePosition);
    map.on("resize", updatePosition);

    return () => {
      map.off("move", updatePosition);
      map.off("resize", updatePosition);
    };
  }, [map, vertex.lngLat]);

  return (
    <div
      className={styles.menu}
      style={{ left: `${position.x}px`, top: `${position.y}px` }}
      role="menu"
      aria-label="Line point actions"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        role="menuitem"
        className={styles.deleteButton}
        disabled={!vertex.canDelete}
        title={vertex.canDelete ? undefined : "A line needs at least two points"}
        onClick={onDelete}
      >
        <Trash2 size={14} aria-hidden="true" />
        Delete point
      </button>
    </div>
  );
}
