import { Trash2 } from "lucide-react";
import { getToolDefinition } from "../../../features/drawing-tools";
import { MarkerIconPicker } from "../../../features/marker-icons";
import {
  getVisualFields,
  type SelectedObjectPresentation,
  type VisualProperties,
} from "../../../features/map-objects";
import { Button } from "../../../shared/ui/button";
import { ColorField } from "./color-field";
import { RangeField } from "./range-field";
import styles from "./object-properties-panel.module.css";

interface ObjectPropertiesPanelProps {
  object: SelectedObjectPresentation;
  onStyleChange: (patch: Partial<VisualProperties>) => void;
  onDelete: () => void;
}

function getWidthLabel(geometryType: SelectedObjectPresentation["geometryType"]): string {
  if (geometryType === "Point") {
    return "Size";
  }

  if (geometryType === "Polygon") {
    return "Outline width";
  }

  return "Line width";
}

export function ObjectPropertiesPanel({
  object,
  onStyleChange,
  onDelete,
}: ObjectPropertiesPanelProps) {
  const tool = getToolDefinition(object.mode);
  const fields = getVisualFields(object.geometryType, object.mode);
  const opacityPercent = Math.round(object.style.opacity * 100);
  const fillOpacityPercent = Math.round(object.style.fillOpacity * 100);

  return (
    <aside className={styles.panel} aria-label="Object properties">
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>Selected object</span>
          <h2 className={styles.title}>{tool.label}</h2>
        </div>
        <span className={styles.typeBadge}>{object.geometryType}</span>
      </div>

      {fields.length === 0 ? (
        <p className={styles.hint}>
          This object has no editable style properties.
        </p>
      ) : (
        <div className={styles.fields}>
          {fields.includes("markerIcon") ? (
            <div className={styles.field}>
              <span className={styles.label}>Icon</span>
              <MarkerIconPicker
                value={object.style.markerIcon}
                onChange={(markerIcon) => onStyleChange({ markerIcon })}
              />
              <p className={styles.fieldHint}>
                Drag the marker to change its position.
              </p>
            </div>
          ) : null}

          {fields.includes("color") ? (
            <ColorField
              label={object.geometryType === "Polygon" ? "Outline color" : "Color"}
              value={object.style.color}
              onChange={(color) => onStyleChange({ color })}
            />
          ) : null}

          {fields.includes("width") ? (
            <RangeField
              label={getWidthLabel(object.geometryType)}
              value={Math.round(object.style.width)}
              min={1}
              max={object.geometryType === "Point" ? 20 : 16}
              step={1}
              displayValue={`${Math.round(object.style.width)} px`}
              onChange={(width) => onStyleChange({ width })}
            />
          ) : null}

          {fields.includes("opacity") ? (
            <RangeField
              label="Opacity"
              value={opacityPercent}
              min={0}
              max={100}
              step={5}
              displayValue={`${opacityPercent}%`}
              onChange={(value) => onStyleChange({ opacity: value / 100 })}
            />
          ) : null}

          {fields.includes("fillColor") ? (
            <ColorField
              label="Fill color"
              value={object.style.fillColor}
              onChange={(fillColor) => onStyleChange({ fillColor })}
            />
          ) : null}

          {fields.includes("fillOpacity") ? (
            <RangeField
              label="Fill opacity"
              value={fillOpacityPercent}
              min={0}
              max={100}
              step={5}
              displayValue={`${fillOpacityPercent}%`}
              onChange={(value) => onStyleChange({ fillOpacity: value / 100 })}
            />
          ) : null}
        </div>
      )}

      <div className={styles.footer}>
        <Button
          variant="danger"
          size="sm"
          className={styles.deleteButton}
          onClick={onDelete}
        >
          <Trash2 size={14} aria-hidden="true" />
          Delete object
        </Button>
      </div>
    </aside>
  );
}
