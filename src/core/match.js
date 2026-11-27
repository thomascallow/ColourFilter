import { SEASONS } from './palettes.js';
import { hexToOklab, deltaE } from './color.js';

// Max OKLab distance (x100) from the nearest palette swatch for an item to "pass".
// Calibrated so "normal" matches ~10-25% of arbitrary colours per season (see test/color.test.js).
export const TOLERANCE = { strict: 4, normal: 6, loose: 9 };
// Image-derived colours are noisier (lighting, shading, compression), so they get extra slack.
export const IMAGE_SLACK = 3;

const cache = new Map();
function labsFor(id) {
  let entry = cache.get(id);
  if (!entry) {
    const s = SEASONS.find((x) => x.id === id);
    entry = s ? { colors: s.colors, labs: s.colors.map(hexToOklab) } : { colors: [], labs: [] };
    cache.set(id, entry);
  }
  return entry;
}

/** Nearest swatch in a season's palette. */
export function nearest(lab, seasonId) {
  const { colors, labs } = labsFor(seasonId);
  let best = Infinity, bi = -1;
  for (let i = 0; i < labs.length; i++) {
    const d = deltaE(lab, labs[i]);
    if (d < best) { best = d; bi = i; }
  }
  return { distance: best, nearest: bi >= 0 ? colors[bi] : null };
}

/** Rank all seasons for a single colour (used by the demo page and tests). */
export function rankSeasons(hex) {
  const lab = hexToOklab(hex);
  return SEASONS.map((season) => ({ season, ...nearest(lab, season.id) })).sort((a, b) => a.distance - b.distance);
}
