import type { ReactNode } from "react";
import { Link } from "react-router";
import { ThemeToggle } from "../../theme";
import { SiteHeader } from "../../../shared/ui/site-header";
import styles from "./auth-layout.module.css";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  notice?: string | null;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  notice,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <main className={styles.page}>
      <SiteHeader logoTo="/" className={styles.topBar}>
        <Link to="/" className={styles.backLink}>
          Back to home
        </Link>
        <ThemeToggle />
      </SiteHeader>
      <section className={styles.card}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
        {notice ? (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        ) : null}
        {children}
        <footer className={styles.footer}>{footer}</footer>
      </section>
    </main>
  );
}
