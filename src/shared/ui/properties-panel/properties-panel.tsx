import type { ReactNode } from "react";
import styles from "./properties-panel.module.css";

interface PropertiesPanelProps {
  eyebrow: string;
  title: string;
  ariaLabel: string;
  badge?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function PropertiesPanel({
  eyebrow,
  title,
  ariaLabel,
  badge,
  footer,
  children,
}: PropertiesPanelProps) {
  return (
    <aside className={styles.panel} aria-label={ariaLabel}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{eyebrow}</span>
          <h2 className={styles.title}>{title}</h2>
        </div>
        {badge ? <span className={styles.typeBadge}>{badge}</span> : null}
      </div>

      <div className={styles.body}>{children}</div>

      {footer ? <div className={styles.footer}>{footer}</div> : null}
    </aside>
  );
}

interface PropertiesPanelFieldProps {
  label: string;
  hint?: string;
  children: ReactNode;
}

export function PropertiesPanelField({
  label,
  hint,
  children,
}: PropertiesPanelFieldProps) {
  return (
    <div className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
      {hint ? <p className={styles.fieldHint}>{hint}</p> : null}
    </div>
  );
}

interface PropertiesPanelHintProps {
  children: ReactNode;
}

export function PropertiesPanelHint({ children }: PropertiesPanelHintProps) {
  return <p className={styles.hint}>{children}</p>;
}
