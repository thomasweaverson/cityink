import { describe, expect, it } from "vitest";
import {
  DEFAULT_MARKER_ICON_ID,
  MARKER_ICON_DEFINITIONS,
  MARKER_ICON_IDS,
  getMarkerIconUrl,
  readMarkerIconId,
} from "../../../src/features/marker-icons";

describe("marker icons", () => {
  it("exposes the planned lucide icon set with unique ids", () => {
    expect(MARKER_ICON_IDS).toEqual([
      "map-pin",
      "pin",
      "plus",
      "check",
      "star",
      "flag",
      "landmark",
      "camera",
      "utensils",
      "tent",
      "paw-print",
      "bird",
      "trees",
      "home",
    ]);
    expect(MARKER_ICON_DEFINITIONS).toHaveLength(MARKER_ICON_IDS.length);
    expect(new Set(MARKER_ICON_DEFINITIONS.map((icon) => icon.id)).size).toBe(
      MARKER_ICON_IDS.length,
    );
  });

  it("reads valid icon ids and falls back to the default icon", () => {
    expect(readMarkerIconId("star")).toBe("star");
    expect(readMarkerIconId("unknown-icon")).toBe(DEFAULT_MARKER_ICON_ID);
    expect(readMarkerIconId(undefined)).toBe(DEFAULT_MARKER_ICON_ID);
    expect(readMarkerIconId(42)).toBe(DEFAULT_MARKER_ICON_ID);
  });

  it("keeps the default marker as a plain pin without a glyph", () => {
    const svg = decodeURIComponent(
      getMarkerIconUrl("map-pin").replace(
        "data:image/svg+xml;charset=utf-8,",
        "",
      ),
    );

    expect(svg).toContain('<circle cx="16" cy="13.5" r="4" fill="#ffffff"/>');
    expect(svg).not.toContain("<g transform=");
  });

  it("builds and caches marker svg data urls from lucide glyphs", () => {
    const starUrl = getMarkerIconUrl("star");
    const homeUrl = getMarkerIconUrl("home");

    expect(starUrl).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
    expect(getMarkerIconUrl("star")).toBe(starUrl);
    expect(starUrl).not.toBe(homeUrl);

    const svg = decodeURIComponent(
      starUrl.replace("data:image/svg+xml;charset=utf-8,", ""),
    );
    expect(svg).toContain('viewBox="0 0 32 40"');
    expect(svg).toContain("#3f97e0");
    expect(svg).toContain('transform="translate(9 6.5) scale(0.583333)"');
    expect(svg).toContain('stroke="#ffffff"');
  });
});
