import type { ReactNode } from "react";
import { cx } from "../../lib/cx";
import { Logo } from "../logo";
import styles from "./site-header.module.css";

interface SiteHeaderProps {
  children?: ReactNode;
  logoTo?: string;
  className?: string;
}

export function SiteHeader({ children, logoTo, className }: SiteHeaderProps) {
  return (
    <header className={cx(styles.header, className)}>
      <Logo size="lg" to={logoTo} />
      {children ? <nav className={styles.nav}>{children}</nav> : null}
    </header>
  );
}
