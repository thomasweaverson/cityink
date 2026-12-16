import { Link } from "react-router";
import { cx } from "../../lib/cx";
import styles from "./logo.module.css";

export type LogoSize = "sm" | "md" | "lg";

interface LogoProps {
  size?: LogoSize;
  className?: string;
  to?: string;
}

export function Logo({ size = "md", className, to }: LogoProps) {
  const content = (
    <>
      <span aria-hidden="true" className={styles.mark} />
      cityINK
    </>
  );

  if (to) {
    return (
      <Link to={to} className={cx(styles.logo, styles.link, styles[size], className)}>
        {content}
      </Link>
    );
  }

  return (
    <span className={cx(styles.logo, styles[size], className)}>
      {content}
    </span>
  );
}
