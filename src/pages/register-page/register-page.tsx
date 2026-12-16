import { Info } from "lucide-react";
import { Link } from "react-router";
import { cx } from "../../shared/lib/cx";
import { AuthLayout } from "../../features/auth/ui/auth-layout";
import { RegisterForm } from "../../features/auth/ui/register-form";
import styles from "./register-page.module.css";

function TelegramIcon() {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 24 24"
      width={15}
      height={15}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 .5C5.37.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.2 11.39.6.11.82-.26.82-.58 0-.29-.01-1.04-.02-2.05-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.75.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.34-5.47-5.95 0-1.31.47-2.39 1.24-3.23-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.92 1.24 3.23 0 4.62-2.81 5.64-5.49 5.94.43.37.81 1.1.81 2.22 0 1.6-.01 2.9-.01 3.29 0 .32.22.7.83.58C20.56 22.29 24 17.79 24 12.5 24 5.87 18.63.5 12 .5Z" />
    </svg>
  );
}

export function RegisterPage() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start marking the places, routes and areas that matter to you."
      footer={
        <>
          <p>
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
          <div className={styles.contact}>
            <p className={styles.contactTitle}>Contact me:</p>
            <div className={styles.socials}>
              <a
                className={styles.socialLink}
                href="https://t.me/vegog"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className={cx(styles.iconBadge, styles.telegramBadge)}>
                  <TelegramIcon />
                </span>
                vegog
              </a>
              <a
                className={styles.socialLink}
                href="https://github.com/thomasweaverson"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className={cx(styles.iconBadge, styles.githubBadge)}>
                  <GitHubIcon />
                </span>
                thomasweaverson
              </a>
            </div>
          </div>
        </>
      }
    >
      <div className={styles.note} role="note">
        <Info className={styles.noteIcon} size={16} aria-hidden="true" />
        <p>
          <strong>A quick heads-up:</strong> CityInk is currently a pet project.
          For now, sign-up works without email verification and password reset
          isn&apos;t available, so pick a password you&apos;ll remember.
        </p>
      </div>
      <RegisterForm />
    </AuthLayout>
  );
}
