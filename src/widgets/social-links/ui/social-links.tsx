import { Send } from "lucide-react";
import { Tooltip } from "../../../shared/ui/tooltip";
import styles from "./social-links.module.css";

const GITHUB_URL = "https://github.com/thomasweaverson/";
const TELEGRAM_HANDLE = "vegog";
const TELEGRAM_URL = `https://t.me/${TELEGRAM_HANDLE}`;

function GitHubIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.63.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.55-1.14-4.55-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.38 9.38 0 0 1 2.5-.34c.85 0 1.71.12 2.5.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.59.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

export function SocialLinks() {
  return (
    <nav className={styles.socialLinks} aria-label="Author links">
      <Tooltip content="Author's GitHub" side="right">
        <a
          className={styles.link}
          href={GITHUB_URL}
          target="_blank"
          rel="noreferrer noopener"
          aria-label="GitHub profile"
        >
          <GitHubIcon />
        </a>
      </Tooltip>
      <Tooltip content={`@${TELEGRAM_HANDLE}`} side="right">
        <a
          className={styles.link}
          href={TELEGRAM_URL}
          target="_blank"
          rel="noreferrer noopener"
          aria-label={`Telegram @${TELEGRAM_HANDLE}`}
        >
          <Send size={18} aria-hidden="true" />
        </a>
      </Tooltip>
    </nav>
  );
}
