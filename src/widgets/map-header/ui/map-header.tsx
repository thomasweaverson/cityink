import { useEffect, useRef } from "react";
import { ChevronDown, LogOut } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../app/store/hooks";
import {
  selectUserMenuOpen,
  setUserMenuOpen,
} from "../../../app/store/ui-slice";
import { SyncStatus } from "../../../features/map-objects";
import { cx } from "../../../shared/lib/cx";
import { Button } from "../../../shared/ui/button/button";
import { Tooltip } from "../../../shared/ui/tooltip/tooltip";
import styles from "./map-header.module.css";

interface MapHeaderProps {
  mapName: string;
  userEmail: string;
  userName: string;
  onSignOut: () => void;
  isSigningOut: boolean;
  onRetrySync: () => void;
}

export function MapHeader({
  mapName,
  userEmail,
  userName,
  onSignOut,
  isSigningOut,
  onRetrySync,
}: MapHeaderProps) {
  const dispatch = useAppDispatch();
  const isMenuOpen = useAppSelector(selectUserMenuOpen);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;

      if (
        menuRef.current &&
        target instanceof Node &&
        !menuRef.current.contains(target)
      ) {
        dispatch(setUserMenuOpen(false));
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dispatch(setUserMenuOpen(false));
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen, dispatch]);

  const displayName = userName.trim().length > 0 ? userName.trim() : userEmail;
  const initial = displayName.charAt(0).toUpperCase() || "?";

  const handleSignOut = () => {
    dispatch(setUserMenuOpen(false));
    onSignOut();
  };

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <span className={styles.brandMark} aria-hidden="true">
          C
        </span>
        <span className={styles.brand}>cityink</span>
        <span className={styles.divider} aria-hidden="true" />
        <span className={styles.mapName} title={mapName}>
          {mapName}
        </span>
      </div>

      <div className={styles.right}>
        <SyncStatus onRetry={onRetrySync} />

        <div className={styles.userMenu} ref={menuRef}>
          <button
            type="button"
            className={styles.userButton}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            aria-label="User menu"
            onClick={() => dispatch(setUserMenuOpen(!isMenuOpen))}
          >
            <span className={styles.avatar} aria-hidden="true">
              {initial}
            </span>
            <span className={styles.userEmail}>{userEmail}</span>
            <ChevronDown
              size={14}
              className={cx(styles.chevron, isMenuOpen ? styles.chevronOpen : undefined)}
              aria-hidden="true"
            />
          </button>

          {isMenuOpen ? (
            <div className={styles.dropdown} role="menu" aria-label="User menu">
              <div className={styles.userInfo}>
                <span className={styles.userInfoName}>{displayName}</span>
                <span className={styles.userInfoEmail}>{userEmail}</span>
              </div>
              <div className={styles.dropdownDivider} />
              <button
                type="button"
                role="menuitem"
                className={styles.menuItem}
                onClick={handleSignOut}
                disabled={isSigningOut}
              >
                <LogOut size={15} aria-hidden="true" />
                {isSigningOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          ) : null}
        </div>

        <Tooltip content="Sign out" side="bottom">
          <Button
            variant="ghost"
            size="icon"
            className={styles.signOutButton}
            aria-label="Sign out"
            onClick={handleSignOut}
            isLoading={isSigningOut}
          >
            <LogOut size={17} aria-hidden="true" />
          </Button>
        </Tooltip>
      </div>
    </header>
  );
}
