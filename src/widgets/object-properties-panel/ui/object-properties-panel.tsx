import { RotateCcw, Trash2 } from "lucide-react";
import { getToolDefinition } from "../../../features/drawing-tools";
import { MarkerIconPicker } from "../../../features/marker-icons";
import {
  getVisualFields,
  getWidthFieldLabel,
  type SelectedObjectPresentation,
  type VisualProperties,
} from "../../../features/map-objects";
import { Button } from "../../../shared/ui/button";
import {
  ColorField,
  PropertiesPanel,
  PropertiesPanelField,
  PropertiesPanelHint,
  RangeField,
} from "../../../shared/ui/properties-panel";

interface ObjectPropertiesPanelProps {
  object: SelectedObjectPresentation;
  onStyleChange: (patch: Partial<VisualProperties>) => void;
  onReset: () => void;
  onDelete: () => void;
}

export function ObjectPropertiesPanel({
  object,
  onStyleChange,
  onReset,
  onDelete,
}: ObjectPropertiesPanelProps) {
  const tool = getToolDefinition(object.mode);
  const fields = getVisualFields(object.geometryType, object.mode);
  const opacityPercent = Math.round(object.style.opacity * 100);
  const fillOpacityPercent = Math.round(object.style.fillOpacity * 100);

  return (
    <PropertiesPanel
      eyebrow="Selected object"
      title={tool.label}
      badge={object.geometryType}
      ariaLabel="Object properties"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onReset}>
            <RotateCcw size={14} aria-hidden="true" />
            Reset to defaults
          </Button>
          <Button variant="danger" size="sm" onClick={onDelete}>
            <Trash2 size={14} aria-hidden="true" />
            Delete object
          </Button>
        </>
      }
    >
      {fields.length === 0 ? (
        <PropertiesPanelHint>
          This object has no editable style properties.
        </PropertiesPanelHint>
      ) : (
        <>
          {fields.includes("markerIcon") ? (
            <PropertiesPanelField
              label="Icon"
              hint="Drag the marker to change its position."
            >
              <MarkerIconPicker
                value={object.style.markerIcon}
                onChange={(markerIcon) => onStyleChange({ markerIcon })}
              />
            </PropertiesPanelField>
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
              label={getWidthFieldLabel(object.geometryType)}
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
        </>
      )}
    </PropertiesPanel>
  );
}
