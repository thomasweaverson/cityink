import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Spinner } from "../spinner/spinner";
import styles from "./page-status.module.css";

interface PageStatusProps {
  title: string;
  description?: string;
  isLoading?: boolean;
  action?: ReactNode;
}

export function PageStatus({
  title,
  description,
  isLoading = false,
  action,
}: PageStatusProps) {
  return (
    <main className={styles.page}>
      <div className={styles.card} role={isLoading ? "status" : "alert"}>
        {isLoading ? (
          <Spinner size={24} />
        ) : (
          <AlertCircle size={24} className={styles.icon} aria-hidden="true" />
        )}
        <h1 className={styles.title}>{title}</h1>
        {description ? <p className={styles.description}>{description}</p> : null}
        {action ? <div className={styles.action}>{action}</div> : null}
      </div>
    </main>
  );
}
