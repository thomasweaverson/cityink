import { LogOut } from "lucide-react";
import { SyncStatus } from "../../../features/map-objects";
import { ThemeToggle } from "../../../features/theme";
import { Button } from "../../../shared/ui/button";
import { Logo } from "../../../shared/ui/logo";
import { Tooltip } from "../../../shared/ui/tooltip";
import styles from "./map-header.module.css";

interface MapHeaderProps {
  userEmail: string;
  onSignOut: () => void;
  isSigningOut: boolean;
  onRetrySync: () => void;
}

export function MapHeader({
  userEmail,
  onSignOut,
  isSigningOut,
  onRetrySync,
}: MapHeaderProps) {
  const initial = userEmail.trim().charAt(0).toUpperCase() || "?";

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <Logo size="sm" />
      </div>

      <div className={styles.right}>
        <SyncStatus onRetry={onRetrySync} />

        <ThemeToggle className={styles.themeToggle} />

        <div className={styles.user}>
          <span className={styles.avatar} aria-hidden="true">
            {initial}
          </span>
          <span className={styles.userEmail}>{userEmail}</span>
        </div>

        <Tooltip content="Sign out" side="bottom">
          <Button
            variant="ghost"
            size="icon"
            className={styles.signOutButton}
            aria-label="Sign out"
            onClick={onSignOut}
            isLoading={isSigningOut}
          >
            <LogOut size={17} aria-hidden="true" />
          </Button>
        </Tooltip>
      </div>
    </header>
  );
}
