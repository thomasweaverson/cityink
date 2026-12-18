import { ArrowRight, Footprints, LineSquiggle, MapPin } from "lucide-react";
import { Link, Navigate } from "react-router";
import { useGetSessionQuery } from "../../features/auth";
import { ThemeToggle } from "../../features/theme";
import { PageStatus } from "../../shared/ui/page-status";
import { SiteHeader } from "../../shared/ui/site-header";
import { MapPreview } from "../../widgets/map-preview";
import styles from "./welcome-page.module.css";

export function WelcomePage() {
  const { data: session, isLoading } = useGetSessionQuery();

  if (isLoading) {
    return <PageStatus isLoading title="Checking your session…" />;
  }

  if (session) {
    return <Navigate to="/map" replace />;
  }

  return (
    <main className={styles.page}>
      <SiteHeader>
        <Link to="/login" className={styles.signIn}>
          Sign in
        </Link>
        <ThemeToggle />
      </SiteHeader>

      <section className={styles.hero}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>Personal map</span>
          <h1 className={styles.title}>
            Walk
            <br />
            Fill
            <br />
            Remember
          </h1>
          <p className={styles.description}>
            Ink your personal map. Draw where you&apos;ve walked. Trace your
            footsteps, sketch your routes, and color in the cities you explore.
          </p>
          <div className={styles.actions}>
            <Link to="/register" className={styles.primaryLink}>
              Get started
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/login" className={styles.secondaryLink}>
              Sign in
            </Link>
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
