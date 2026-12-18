import { CircleDot, MapPin, Pentagon, Spline } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import styles from "./map-preview.module.css";

const TOOLS: Array<{ icon: LucideIcon; active?: boolean }> = [
  { icon: Spline, active: true },
  { icon: Pentagon },
  { icon: CircleDot },
];

const BLOCKS = [
  "M 62 112 L 148 104 L 154 168 L 68 176 Z",
  "M 182 100 L 262 94 L 266 156 L 188 164 Z",
  "M 302 88 L 378 82 L 382 140 L 306 148 Z",
  "M 192 208 L 268 202 L 274 268 L 198 274 Z",
  "M 308 184 L 378 178 L 384 242 L 314 250 Z",
  "M 302 288 L 380 282 L 386 338 L 308 346 Z",
  "M 180 292 L 262 286 L 268 336 L 186 344 Z",
  "M 62 302 L 142 294 L 148 350 L 68 356 Z",
];

const MINOR_ROADS = [
  "M -10 96 L 530 64",
  "M -10 268 C 120 258 280 274 530 248",
  "M 288 -10 L 300 370",
  "M 76 190 L 92 370",
  "M 468 150 L 480 370",
];

const MAJOR_ROADS = [
  "M -10 186 C 120 176 240 196 530 166",
  "M 172 -10 C 166 120 186 240 166 370",
  "M 412 -10 L 398 370",
  "M 20 340 C 140 270 250 210 390 152 C 450 128 500 110 540 100",
];

export function MapPreview() {
  return (
    <div className={styles.preview} aria-hidden="true">
      <div className={styles.previewPanel}>
        <div className={styles.previewMap}>
          <svg viewBox="0 0 520 360" className={styles.previewSvg}>
            <rect
              width="520"
              height="360"
              className={styles.previewBg}
            />

            <g className={styles.previewBlocks}>
              {BLOCKS.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>

            <g className={styles.previewParks}>
              <path d="M 40 206 L 132 196 L 142 272 L 56 284 Z" />
              <path d="M 396 36 L 486 28 L 492 92 L 404 100 Z" />
              <path d="M 196 150 L 252 144 L 258 184 L 202 190 Z" />
            </g>

            <g fill="none" strokeLinecap="round">
              <path
                d="M -20 34 C 70 70 150 24 220 48 C 300 76 360 62 420 44 C 470 30 505 48 540 40"
                className={styles.previewWaterOuter}
                strokeWidth="32"
              />
              <path
                d="M -20 34 C 70 70 150 24 220 48 C 300 76 360 62 420 44 C 470 30 505 48 540 40"
                className={styles.previewWaterInner}
                strokeWidth="20"
              />
            </g>

            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {MINOR_ROADS.map((d) => (
                <path
                  key={d}
                  d={d}
                  className={styles.previewMinorCasing}
                  strokeWidth="8"
                />
              ))}
              {MINOR_ROADS.map((d) => (
                <path
                  key={d}
                  d={d}
                  className={styles.previewMinorRoad}
                  strokeWidth="5"
                />
              ))}
              {MAJOR_ROADS.map((d) => (
                <path
                  key={d}
                  d={d}
                  className={styles.previewMajorCasing}
                  strokeWidth="15"
                />
              ))}
              {MAJOR_ROADS.map((d) => (
                <path
                  key={d}
                  d={d}
                  className={styles.previewMajorRoad}
                  strokeWidth="10"
                />
              ))}
            </g>

            <path
              d="M 318 248 L 374 210 L 436 236 L 400 292 L 330 294 Z"
              className={styles.previewArea}
              fillOpacity="0.12"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
            <path
              d="M 122 264 C 190 220 242 238 300 166 C 338 122 394 118 456 146"
              fill="none"
              className={styles.previewRoute}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle
              cx="122"
              cy="264"
              r="8"
              className={styles.previewNode}
              strokeWidth="3"
            />
            <circle
              cx="300"
              cy="166"
              r="8"
              className={styles.previewNodeHollow}
              strokeWidth="3"
            />
            <circle
              cx="456"
              cy="146"
              r="8"
              className={styles.previewNode}
              strokeWidth="3"
            />
          </svg>

          <div className={styles.previewTools}>
            {TOOLS.map(({ icon: Icon, active }, index) => (
              <span
                key={index}
                className={active ? styles.previewToolActive : undefined}
              >
                <Icon size={14} aria-hidden="true" />
              </span>
            ))}
          </div>

          <div className={styles.previewBadge}>
            <MapPin size={13} aria-hidden="true" />
            My World Map
          </div>
          <div className={styles.previewSave}>Saved</div>
        </div>
      </div>
    </div>
  );
}
