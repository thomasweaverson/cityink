import { ArrowRight, Footprints, LineSquiggle, MapPin } from "lucide-react";
import { Link } from "react-router";
import { useGetSessionQuery } from "../../features/auth/api/auth-api";
import { MapPreview } from "../../widgets/map-preview";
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

        <div className={styles.previewSlot}>
          <MapPreview />
        </div>
      </section>
    </main>
  );
}
