import { ArrowRight, Footprints, LineSquiggle, MapPin } from "lucide-react";
import { Link } from "react-router";
import { useGetSessionQuery } from "../../features/auth/api/auth-api";
import styles from "./welcome-page.module.css";

export function WelcomePage() {
  const { data: session } = useGetSessionQuery();
  const startTarget = session ? "/map" : "/register";

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link to="/" className={styles.brand}>
          <span aria-hidden="true" className={styles.brandMark} />
          cityINK
        </Link>
        <nav className={styles.nav}>
          {session ? (
            <Link to="/map" className={styles.signIn}>
              Open map
            </Link>
          ) : (
            <Link to="/login" className={styles.signIn}>
              Sign in
            </Link>
          )}
        </nav>
      </header>

      <section className={styles.hero}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>Personal map</span>
          <h1 className={styles.title}>
            Walk
            <br />
            Mark it on the map
          </h1>
          <p className={styles.description}>
            Ink your personal map. Draw where you&apos;ve walked. Trace your
            footsteps, sketch your routes, and color in the cities you explore.
          </p>
          <div className={styles.actions}>
            <Link to={startTarget} className={styles.primaryLink}>
              Get started
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            {!session ? (
              <Link to="/login" className={styles.secondaryLink}>
                Sign in
              </Link>
            ) : null}
          </div>
          <ul className={styles.points}>
            <li>
              <MapPin size={15} aria-hidden="true" />

              Mark places and landmarks
            </li>
            <li>
              <LineSquiggle size={15} aria-hidden="true" />
              Draw routes and areas
            </li>
            <li>
              <Footprints size={15} aria-hidden="true" />
              Go somewhere you’ve never been before
            </li>
          </ul>
        </div>

        <div className={styles.preview} aria-hidden="true">
          <div className={styles.previewPanel}>
            <div className={styles.previewMap}>
              <svg viewBox="0 0 520 360" className={styles.previewSvg}>
                <defs>
                  <pattern
                    id="cityink-preview-grid"
                    width="40"
                    height="40"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect width="520" height="360" fill="#f8fafc" />
                <rect
                  width="520"
                  height="360"
                  fill="url(#cityink-preview-grid)"
                />
                <path
                  d="M 36 238 C 104 184 152 226 214 170 C 268 122 330 100 470 132"
                  fill="none"
                  stroke="#c7d2fe"
                  strokeWidth="34"
                  strokeLinecap="round"
                  opacity="0.45"
                />
                <path
                  d="M 318 248 L 374 210 L 436 236 L 400 292 L 330 294 Z"
                  fill="#6366f1"
                  fillOpacity="0.12"
                  stroke="#6366f1"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
                <path
                  d="M 122 264 C 190 220 242 238 300 166 C 338 122 394 118 456 146"
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <circle
                  cx="122"
                  cy="264"
                  r="8"
                  fill="#4f46e5"
                  stroke="#ffffff"
                  strokeWidth="3"
                />
                <circle
                  cx="300"
                  cy="166"
                  r="8"
                  fill="#ffffff"
                  stroke="#4f46e5"
                  strokeWidth="3"
                />
                <circle
                  cx="456"
                  cy="146"
                  r="8"
                  fill="#4f46e5"
                  stroke="#ffffff"
                  strokeWidth="3"
                />
              </svg>
              <div className={styles.previewTools}>
                <span className={styles.previewToolActive} />
                <span />
                <span />
                <span />
              </div>
              <div className={styles.previewBadge}>
                <MapPin size={13} aria-hidden="true" />
                My World Map
              </div>
              <div className={styles.previewSave}>Saved</div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
