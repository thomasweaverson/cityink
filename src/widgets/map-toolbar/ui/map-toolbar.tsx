import { Fragment } from "react";
import {
  Circle,
  CircleDot,
  Diamond,
  Ellipse,
  MapPin,
  MousePointer2,
  Pentagon,
  Square,
  Waypoints,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../app/store/hooks";
import {
  selectActiveTool,
  selectDrawingSettings,
  setActiveTool,
  setDrawingSettings,
  TOOL_DEFINITIONS,
  type ToolId,
} from "../../../features/drawing-tools";
import {
  MarkerIconPicker,
  type MarkerIconId,
} from "../../../features/marker-icons";
import { cx } from "../../../shared/lib/cx";
import { Tooltip } from "../../../shared/ui/tooltip";
import styles from "./map-toolbar.module.css";

const TOOL_ICONS: Record<ToolId, LucideIcon> = {
  select: MousePointer2,
  point: CircleDot,
  marker: MapPin,
  linestring: Waypoints,
  polygon: Pentagon,
  rectangle: Square,
  "angled-rectangle": Diamond,
  circle: Circle,
  ellipse: Ellipse,
};

const SEPARATOR_BEFORE_TOOL_IDS: ReadonlySet<ToolId> = new Set([
  "point",
  "linestring",
  "polygon",
]);

export function MapToolbar() {
  const dispatch = useAppDispatch();
  const activeTool = useAppSelector(selectActiveTool);
  const drawingSettings = useAppSelector(selectDrawingSettings);

  const handleMarkerIconChange = (markerIcon: MarkerIconId) => {
    dispatch(setDrawingSettings({ markerIcon }));
  };

  return (
    <>
      <div
        className={styles.toolbar}
        role="toolbar"
        aria-label="Drawing tools"
        aria-orientation="vertical"
      >
        {TOOL_DEFINITIONS.map((tool) => {
          const Icon = TOOL_ICONS[tool.id];
          const active = tool.id === activeTool;
          const showSeparator = SEPARATOR_BEFORE_TOOL_IDS.has(tool.id);

          return (
            <Fragment key={tool.id}>
              {showSeparator ? <span className={styles.separator} aria-hidden="true" /> : null}
              <Tooltip content={tool.description} side="right">
                <button
                  type="button"
                  className={cx(styles.toolButton, active ? styles.active : undefined)}
                  aria-label={`${tool.label}: ${tool.description}`}
                  aria-pressed={active}
                  onClick={() => dispatch(setActiveTool(tool.id))}
                >
                  <Icon size={18} aria-hidden="true" />
                </button>
              </Tooltip>
            </Fragment>
          );
        })}
      </div>

      {activeTool === "marker" ? (
        <aside
          className={styles.markerIconPalette}
          aria-label="Marker icon selection"
        >
          <span className={styles.paletteTitle}>Marker icon</span>
          <MarkerIconPicker
            value={drawingSettings.markerIcon}
            onChange={handleMarkerIconChange}
          />
        </aside>
      ) : null}
    </>
  );
}
