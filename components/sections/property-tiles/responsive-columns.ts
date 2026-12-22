import type { CSSProperties } from "react";

/**
 * Columns follow "Tiles Per Row" at full width, but are capped on narrow canvases so cards stay
 * readable: 1 column on mobile, up to 2 from 512px, up to 3 from 768px (tablet), all from 1024px.
 * Container queries (@lg, @3xl, @5xl) mean this follows the width of the page, or of the column
 * the section sits in, not the browser window.
 *
 * The values are passed as CSS variables; RESPONSIVE_COLUMNS_CLASS picks one per breakpoint into --cols.
 */
export function responsiveColumnsStyle(tilesPerRow: number): CSSProperties {
  return {
    "--cols-md": Math.min(tilesPerRow, 2),
    "--cols-lg": Math.min(tilesPerRow, 3),
    "--cols-xl": tilesPerRow,
  } as CSSProperties;
}

export const RESPONSIVE_COLUMNS_CLASS =
  "[--cols:1] @lg:[--cols:var(--cols-md)] @3xl:[--cols:var(--cols-lg)] @5xl:[--cols:var(--cols-xl)]";