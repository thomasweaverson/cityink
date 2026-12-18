import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { Button } from "../../../shared/ui/button";
import { Tooltip } from "../../../shared/ui/tooltip";
import { useTheme } from "../model/theme-context";
import type { Theme, ThemePreference } from "../model/theme";

const ICONS: Record<ThemePreference, LucideIcon> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
};

const PREFERENCE_NAMES: Record<ThemePreference, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

const NEXT_THEME_NAMES: Record<Theme, string> = {
  light: "dark",
  dark: "light",
};

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { preference, resolvedTheme, toggleTheme } = useTheme();
  const Icon = ICONS[preference];
  const nextTheme = NEXT_THEME_NAMES[resolvedTheme];

  const stateLabel =
    preference === "system"
      ? `System (${resolvedTheme})`
      : PREFERENCE_NAMES[preference];

  const accessibleLabel = `Theme: ${stateLabel}. Switch to ${nextTheme} theme.`;

  const tooltipContent =
    preference === "system"
      ? `System theme (${resolvedTheme}) — switch to ${nextTheme}`
      : `Switch to ${nextTheme} theme`;

  return (
    <Tooltip content={tooltipContent} side="bottom">
      <Button
        variant="ghost"
        size="icon"
        className={className}
        aria-label={accessibleLabel}
        onClick={toggleTheme}
      >
        <Icon size={17} aria-hidden="true" />
      </Button>
    </Tooltip>
  );
}
