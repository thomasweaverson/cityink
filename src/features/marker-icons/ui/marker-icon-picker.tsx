import { cx } from "../../../shared/lib/cx";
import { Tooltip } from "../../../shared/ui/tooltip";
import {
  MARKER_ICON_DEFINITIONS,
  type MarkerIconId,
} from "../model/marker-icons";
import styles from "./marker-icon-picker.module.css";

interface MarkerIconPickerProps {
  value: MarkerIconId;
  onChange: (icon: MarkerIconId) => void;
  ariaLabel?: string;
  className?: string;
}

export function MarkerIconPicker({
  value,
  onChange,
  ariaLabel = "Marker icon",
  className,
}: MarkerIconPickerProps) {
  return (
    <div
      className={cx(styles.picker, className)}
      role="group"
      aria-label={ariaLabel}
    >
      {MARKER_ICON_DEFINITIONS.map((definition) => {
        const { id, label, Icon } = definition;
        const selected = id === value;

        return (
          <Tooltip key={id} content={label} side="top">
            <button
              type="button"
              className={cx(styles.button, selected ? styles.active : undefined)}
              aria-label={`${label} marker icon`}
              aria-pressed={selected}
              onClick={() => onChange(id)}
            >
              <Icon size={18} aria-hidden="true" />
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}
