import { useId, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import styles from "./tooltip.module.css";

type TooltipSide = "top" | "bottom" | "left" | "right";

interface TooltipProps {
  content: string;
  side?: TooltipSide;
  children: ReactNode;
}

export function Tooltip({ content, side = "top", children }: TooltipProps) {
  const tooltipId = useId();

  return (
    <span className={styles.wrapper}>
      <span className={styles.trigger} aria-describedby={tooltipId}>
        {children}
      </span>
      <span
        id={tooltipId}
        role="tooltip"
        className={cx(styles.tooltip, styles[side])}
      >
        {content}
      </span>
    </span>
  );
}
