import { useId } from "react";
import { Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../app/store/hooks";
import {
  selectDeleteDialogOpen,
  setDeleteDialogOpen,
} from "../../../app/store/ui-slice";
import { getToolDefinition } from "../../../features/drawing-tools";
import {
  getVisualFields,
  type SelectedObjectPresentation,
  type VisualProperties,
} from "../../../features/map-objects";
import { Button } from "../../../shared/ui/button/button";
import { Dialog } from "../../../shared/ui/dialog/dialog";
import styles from "./object-properties-panel.module.css";

interface ObjectPropertiesPanelProps {
  object: SelectedObjectPresentation;
  onStyleChange: (patch: Partial<VisualProperties>) => void;
  onDelete: () => void;
}

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function ColorField({ label, value, onChange }: ColorFieldProps) {
  const id = useId();

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.colorControl}>
        <input
          id={id}
          type="color"
          className={styles.colorInput}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
        <span className={styles.colorValue}>{value.toUpperCase()}</span>
      </div>
    </div>
  );
}

interface RangeFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (value: number) => void;
}

function RangeField({
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
}: RangeFieldProps) {
  const id = useId();

  return (
    <div className={styles.field}>
      <div className={styles.fieldHeader}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        <span className={styles.value}>{displayValue}</span>
      </div>
      <input
        id={id}
        type="range"
        className={styles.range}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
    </div>
  );
}

export function ObjectPropertiesPanel({
  object,
  onStyleChange,
  onDelete,
}: ObjectPropertiesPanelProps) {
  const dispatch = useAppDispatch();
  const isDeleteDialogOpen = useAppSelector(selectDeleteDialogOpen);
  const tool = getToolDefinition(object.mode);
  const fields = getVisualFields(object.geometryType, object.mode);
  const opacityPercent = Math.round(object.style.opacity * 100);
  const fillOpacityPercent = Math.round(object.style.fillOpacity * 100);

  const handleDeleteConfirmed = () => {
    dispatch(setDeleteDialogOpen(false));
    onDelete();
  };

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
          This marker uses the default icon. Drag it to change its position.
        </p>
      ) : (
        <div className={styles.fields}>
          {fields.includes("color") ? (
            <ColorField
              label={object.geometryType === "Polygon" ? "Outline color" : "Color"}
              value={object.style.color}
              onChange={(color) => onStyleChange({ color })}
            />
          ) : null}

          {fields.includes("width") ? (
            <RangeField
              label={
                object.geometryType === "Point"
                  ? "Size"
                  : object.geometryType === "Polygon"
                    ? "Outline width"
                    : "Line width"
              }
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
          onClick={() => dispatch(setDeleteDialogOpen(true))}
        >
          <Trash2 size={14} aria-hidden="true" />
          Delete object
        </Button>
      </div>

      <Dialog
        open={isDeleteDialogOpen}
        title="Delete object?"
        onClose={() => dispatch(setDeleteDialogOpen(false))}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => dispatch(setDeleteDialogOpen(false))}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteConfirmed}>
              Delete
            </Button>
          </>
        }
      >
        <p>
          This object will be permanently removed from your map. This action cannot be
          undone.
        </p>
      </Dialog>
    </aside>
  );
}
