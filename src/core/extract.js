// Pull colour candidates out of a product card, in priority order:
//   1. swatches   (inline/computed background colours on small elements, data-color attrs, swatch images)
//   2. names      (colour words in title, alt text, aria-labels, URL slug)
//   3. image      (dominant colour of the main product image, handled async by the engine)

import { parseCssColor, rgbToHex } from './color.js';
import { parseColorNames } from './names.js';
import { sizeOf, MIN_IMG } from './cards.js';

const DOTLIKE = /dot|indicator|pagination|bullet|arrow|badge|rating|star|chevron|close|wishlist|heart|slick|carousel/i;
const SWATCHY = /swatch|colou?r|variant|chip/i;
const PLACEHOLDER = /spacer|blank|placeholder|pixel|1x1|loading/i;

export function imgUrl(el) {
  const srcset = (el.getAttribute('srcset') || el.getAttribute('data-srcset') || '').split(',')[0].trim().split(/\s+/)[0];
  const cands = [el.currentSrc, el.getAttribute('src'), el.getAttribute('data-src'), el.getAttribute('data-lazy-src'), el.getAttribute('data-original'), srcset].filter(Boolean);
  const real = cands.find((u) => !u.startsWith('data:') && !PLACEHOLDER.test(u)) || cands.find((u) => !u.startsWith('data:'));
  if (!real) return null;
  try { return new URL(real, el.ownerDocument.baseURI).href; } catch { return null; }
}

export function extractCard(card) {
  const options = [];
  const seen = new Set();
  const swatchImgs = [];
  const texts = [];
  const add = (hex, via, label) => {
    const k = hex.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    options.push({ hex: k, via, label });
  };

  const smalls = new Map(); // parent -> [{hex, swatchy}]
  for (const el of [...card.querySelectorAll('*')].slice(0, 300)) {
    if (el.hasAttribute('data-scf-ui')) continue;
    const cls = String(el.getAttribute('class') || '');

    const attr = el.getAttribute('data-color') || el.getAttribute('data-colour') || el.getAttribute('data-swatch-color') ||
      el.getAttribute('data-color-name') || el.getAttribute('data-colour-name');
    if (attr) {
      const rgb = parseCssColor(attr);
      if (rgb) add(rgbToHex(rgb), 'swatch', attr); else texts.push(attr);
    }
    for (const a of ['aria-label', 'title', 'alt']) {
      const v = el.getAttribute(a);
      if (v) texts.push(v);
    }

    const swatchy = SWATCHY.test(cls) || SWATCHY.test(String((el.parentElement && el.parentElement.getAttribute('class')) || ''));
    const { width, height } = sizeOf(el);
    const small = width >= 8 && width <= 48 && height >= 8 && height <= 48 && Math.max(width, height) / Math.min(width, height) <= 2;
    if (!small || DOTLIKE.test(cls)) continue;

    if (el.tagName === 'IMG') {
      const u = swatchy && imgUrl(el);
      if (u) swatchImgs.push({ el, url: u });
      continue;
    }
    if (el.children.length > 0 && !swatchy) continue;
    const rgb = parseCssColor(getComputedStyle(el).backgroundColor);
    if (rgb) {
      const p = el.parentElement;
      if (!smalls.has(p)) smalls.set(p, []);
      smalls.get(p).push({ hex: rgbToHex(rgb), swatchy });
    }
  }
  for (const arr of smalls.values()) {
    const distinct = new Set(arr.map((a) => a.hex));
    if (arr.some((a) => a.swatchy) || distinct.size >= 2) arr.forEach((a) => add(a.hex, 'swatch', 'swatch'));
  }

  // Colour words in text, alt text and URL slug.
  const a = card.tagName === 'A' ? card : card.querySelector('a[href]');
  if (a) {
    try {
      const u = new URL(a.getAttribute('href'), card.ownerDocument.baseURI);
      texts.push(u.pathname.split('/').filter(Boolean).slice(-2).join(' '));
    } catch { /* ignore */ }
  }
  texts.push((card.textContent || '').slice(0, 500));
  for (const n of parseColorNames(texts.join(' | '))) add(n.hex, 'name', n.label);

  // Main product image for the async fallback.
  const imgs = [...card.querySelectorAll('img')]
    .map((el) => ({ el, ...sizeOf(el) }))
    .filter((i) => i.width >= MIN_IMG && i.height >= MIN_IMG)
    .sort((x, y) => y.width * y.height - x.width * x.height);
  const main = imgs[0];

  return {
    options,
    swatchImgs: swatchImgs.slice(0, 8),
    imageEl: main ? main.el : null,
    imageUrl: main ? imgUrl(main.el) : null,
    image: null,
    imgState: 'idle',
  };
}
