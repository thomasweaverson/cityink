import { LoaderCircle } from "lucide-react";
import { cx } from "../../lib/cx";
import styles from "./spinner.module.css";

interface SpinnerProps {
  size?: number;
  className?: string;
}

export function Spinner({ size = 18, className }: SpinnerProps) {
  return (
    <LoaderCircle
      size={size}
      className={cx(styles.spinner, className)}
      aria-hidden="true"
    />
  );
}
