import { RotateCcw } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../app/store/hooks";
import {
  getToolDefinition,
  resetToolSettings,
  selectActiveTool,
  selectActiveToolSettings,
  setToolSettings,
  type DrawingSettings,
  type ToolDefinition,
} from "../../../features/drawing-tools";
import { MarkerIconPicker } from "../../../features/marker-icons";
import {
  getVisualFields,
  getWidthFieldLabel,
  type SimpleGeometryType,
} from "../../../features/map-objects";
import { Button } from "../../../shared/ui/button";
import {
  ColorField,
  PropertiesPanel,
  PropertiesPanelField,
  RangeField,
} from "../../../shared/ui/properties-panel";

function getToolGeometryType(tool: ToolDefinition): SimpleGeometryType {
  if (tool.kind === "line") {
    return "LineString";
  }

  if (tool.kind === "polygon") {
    return "Polygon";
  }

  return "Point";
}

export function ToolSettingsPanel() {
  const dispatch = useAppDispatch();
  const activeTool = useAppSelector(selectActiveTool);
  const settings = useAppSelector(selectActiveToolSettings);

  if (activeTool === "select") {
    return null;
  }

  const tool = getToolDefinition(activeTool);
  const geometryType = getToolGeometryType(tool);
  const fields = getVisualFields(geometryType, tool.id);
  const opacityPercent = Math.round(settings.opacity * 100);
  const fillOpacityPercent = Math.round(settings.fillOpacity * 100);

  const handleChange = (patch: Partial<DrawingSettings>) => {
    dispatch(setToolSettings({ tool: activeTool, patch }));
  };

  const handleReset = () => {
    dispatch(resetToolSettings(activeTool));
  };

  return (
    <PropertiesPanel
      eyebrow={tool.label}
      title={tool.description}
      badge={geometryType}
      ariaLabel={`${tool.label} tool settings`}
      footer={
        <Button variant="secondary" size="sm" onClick={handleReset}>
          <RotateCcw size={14} aria-hidden="true" />
          Reset to defaults
        </Button>
      }
    >
      {fields.includes("markerIcon") ? (
        <PropertiesPanelField label="Icon">
          <MarkerIconPicker
            value={settings.markerIcon}
            onChange={(markerIcon) => handleChange({ markerIcon })}
          />
        </PropertiesPanelField>
      ) : null}

      {fields.includes("color") ? (
        <ColorField
          label={geometryType === "Polygon" ? "Outline color" : "Color"}
          value={settings.color}
          onChange={(color) => handleChange({ color })}
        />
      ) : null}

      {fields.includes("width") ? (
        <RangeField
          label={getWidthFieldLabel(geometryType)}
          value={Math.round(settings.width)}
          min={1}
          max={geometryType === "Point" ? 20 : 16}
          step={1}
          displayValue={`${Math.round(settings.width)} px`}
          onChange={(width) => handleChange({ width })}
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
          onChange={(value) => handleChange({ opacity: value / 100 })}
        />
      ) : null}

      {fields.includes("fillColor") ? (
        <ColorField
          label="Fill color"
          value={settings.fillColor}
          onChange={(fillColor) => handleChange({ fillColor })}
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
          onChange={(value) => handleChange({ fillOpacity: value / 100 })}
        />
      ) : null}
    </PropertiesPanel>
  );
}
