import { hexToOklab, oklabToRgb, rgbToHex } from './color.js';

// Colour name -> representative hex. Deliberately fashion-flavoured.
export const COLOR_NAMES = {
  black: '#111111', white: '#FAFAFA', ivory: '#F6F1E0', cream: '#F3E9CF', 'off white': '#F2EEE6', ecru: '#E6DCC3',
  beige: '#D8C3A5', tan: '#C8A57A', camel: '#C19A6B', khaki: '#B5A27A', taupe: '#9C8878', stone: '#C8BFB1',
  sand: '#D6C3A1', oat: '#DCCDB0', oatmeal: '#D5C8AD', mushroom: '#B6A597', nude: '#D9B9A0', champagne: '#EAD7B5',
  grey: '#8A8D91', gray: '#8A8D91', charcoal: '#3C3F44', slate: '#6B7785', silver: '#C0C4C8',
  navy: '#1F2A4D', 'royal blue': '#2B4FC9', cobalt: '#1F4FD8', blue: '#2F6FD0', 'sky blue': '#7FBFEA',
  'baby blue': '#A9D0F0', 'light blue': '#A7CBEA', 'powder blue': '#B0D4E8', denim: '#4A6FA5', indigo: '#3B3F8F',
  teal: '#1F7F80', petrol: '#14606E', turquoise: '#2EC4B6', aqua: '#5CD3D3', mint: '#A8E6CF',
  sage: '#9BB08F', 'sage green': '#9BB08F', olive: '#6B6B2E', 'olive green': '#6B6B2E',
  forest: '#1F4D2E', 'forest green': '#1F4D2E', 'bottle green': '#0F4D36', emerald: '#0E8A5F', green: '#3C9A4C',
  lime: '#A6D63B', chartreuse: '#B7E02E', pistachio: '#BBD8A0',
  yellow: '#F5D63D', mustard: '#D4A82A', ochre: '#C98B1E', gold: '#C9A227', butter: '#F4E3A0', lemon: '#F6E96A',
  orange: '#F28C28', tangerine: '#F28500', 'burnt orange': '#CC5500', rust: '#B7472A', terracotta: '#C46A4A',
  coral: '#F2735F', salmon: '#F28B7B', peach: '#FFB894', apricot: '#F8B878',
  red: '#D32F2F', cherry: '#C2183A', burgundy: '#6D1F32', wine: '#6E1E3A', maroon: '#6B1A28',
  cranberry: '#9E1B3C', brick: '#A5412F',
  pink: '#F28DB2', blush: '#F4C6C6', rose: '#D98BA0', 'dusty rose': '#C99AA0', fuchsia: '#D81B8A',
  magenta: '#C2158F', 'hot pink': '#FF4FA0', raspberry: '#C2185B', plum: '#6E2F5E', mulberry: '#7A2A4F',
  aubergine: '#4A1F3F', purple: '#7B3FA0', lavender: '#BDA8E0', lilac: '#C8A8D8', mauve: '#A98098', violet: '#7F4FC9',
  brown: '#6B4A32', chocolate: '#4B2E20', coffee: '#5A3E2B', cognac: '#9A4E24', chestnut: '#8A4B2D',
  copper: '#B26A3B', bronze: '#9A6B2F', mocha: '#7A5842', espresso: '#3B2A22', caramel: '#B8793A',
};

// Modifiers nudge lightness (L) and chroma (c multiplier) in OKLab.
const MODS = {
  light: { L: 0.1, c: 0.85 }, pale: { L: 0.14, c: 0.6 }, pastel: { L: 0.12, c: 0.6 },
  dark: { L: -0.14, c: 1 }, deep: { L: -0.12, c: 1.05 }, bright: { L: 0.02, c: 1.3 },
  vivid: { L: 0, c: 1.3 }, dusty: { L: -0.02, c: 0.6 }, soft: { L: 0.02, c: 0.7 },
};

const NOISE = /black\s+friday|cyber\s+monday|rose\s+gold|white\s+label|bluetooth|green\s+tea|red\s+bull|gold\s+coast/g;

const keys = Object.keys(COLOR_NAMES).sort((a, b) => b.length - a.length).map((k) => k.replace(/ /g, '\\s+'));
const modKeys = Object.keys(MODS).join('|');
const RE = new RegExp(`(?:^|[^a-z])((?:${modKeys})\\s+)?(${keys.join('|')})(?=$|[^a-z])`, 'g');

export const normaliseText = (t) =>
  String(t).toLowerCase().replace(/[_\-/|,.:;()&+'’"]+/g, ' ').replace(/\s+/g, ' ');

function applyMod(hex, mod) {
  const [L, a, b] = hexToOklab(hex);
  const m = MODS[mod];
  return rgbToHex(oklabToRgb([Math.min(1, Math.max(0, L + m.L)), a * m.c, b * m.c]));
}

/** Find colour names in free text. Returns [{label, hex}] (unique, in order of appearance). */
export function parseColorNames(text) {
  const t = normaliseText(text).replace(NOISE, ' ');
  const out = [];
  const seen = new Set();
  RE.lastIndex = 0;
  let m;
  while ((m = RE.exec(t))) {
    const base = m[2].replace(/\s+/g, ' ');
    const mod = m[1] && m[1].trim();
    let label = base;
    let hex = COLOR_NAMES[base];
    if (mod) {
      const combined = `${mod} ${base}`;
      if (COLOR_NAMES[combined]) { hex = COLOR_NAMES[combined]; label = combined; }
      else { hex = applyMod(hex, mod); label = combined; }
    }
    if (!seen.has(label)) { seen.add(label); out.push({ label, hex }); }
  }
  return out;
}
