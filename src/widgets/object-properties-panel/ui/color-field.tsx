import { useId } from "react";
import styles from "./object-properties-panel.module.css";

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function ColorField({ label, value, onChange }: ColorFieldProps) {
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
