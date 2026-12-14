import type { Property } from "@/lib/types/property";

/**
 * FNV-1a hash: deterministic (same property → same picture) and well mixed, so ids that
 * differ by one character ("p01", "p02") still get very different colours and layouts.
 */
function hash(value: string): number {
  let h = 2166136261;
  for (const char of value) {
    h ^= char.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

const PALETTES = [
  ["#0ea5e9", "#bae6fd", "#0f766e"],
  ["#f97316", "#fde68a", "#7c2d12"],
  ["#6366f1", "#c7d2fe", "#312e81"],
  ["#10b981", "#d1fae5", "#065f46"],
  ["#ec4899", "#fbcfe8", "#831843"],
  ["#eab308", "#fef9c3", "#713f12"],
] as const;

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c] ?? c);
}

/**
 * Generates an illustrative SVG for a property (sky, sun, hills and a building whose shape
 * depends on the property type). Served by /api/properties/[id]/image and used as the
 * fallback when the real photo can't be loaded.
 */
export function renderPropertyImageSvg(property: Property): string {
  const h = hash(property.id);
  const [sky, light, ground] = PALETTES[h % PALETTES.length] ?? PALETTES[0];
  // Different hash bits from the palette, so sun position and colours vary independently.
  const sunX = 80 + ((h >>> 8) % 440);
  const tall = property.type === "Apartment" || property.type === "Loft";
  const wide = property.type === "Resort" || property.type === "Villa";
  const bw = wide ? 260 : tall ? 140 : 190;
  const bh = tall ? 190 : 120;
  const bx = 300 - bw / 2;
  const by = 330 - bh;

  const windows: string[] = [];
  const cols = Math.max(2, Math.floor(bw / 50));
  const rows = Math.max(1, Math.floor(bh / 55));
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = bx + 18 + c * ((bw - 36) / cols);
      const y = by + 20 + r * 50;
      windows.push(`<rect x="${x.toFixed(0)}" y="${y}" width="22" height="22" rx="3" fill="${light}" opacity="0.9"/>`);
    }
  }

  const roof = tall
    ? `<rect x="${bx - 6}" y="${by - 10}" width="${bw + 12}" height="12" fill="${ground}"/>`
    : `<polygon points="${bx - 16},${by} ${300},${by - 70} ${bx + bw + 16},${by}" fill="${ground}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" role="img" aria-label="${escapeXml(property.title)}">
  <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs>
  <rect width="600" height="400" fill="url(#s)"/>
  <circle cx="${sunX}" cy="90" r="42" fill="#fffbeb" opacity="0.85"/>
  <path d="M0 300 Q150 240 300 290 T600 270 V400 H0 Z" fill="${ground}" opacity="0.55"/>
  ${roof}
  <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="#ffffff" opacity="0.92"/>
  ${windows.join("")}
  <rect x="${300 - 18}" y="${330 - 46}" width="36" height="46" rx="4" fill="${ground}"/>
  <rect y="330" width="600" height="70" fill="${ground}"/>
</svg>`;
}