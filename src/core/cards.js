// Heuristic product-card detection. No per-site selectors.
//
// Idea: a product card is the smallest ancestor of a large image that also contains a price.
// To avoid false positives (hero banners, single product pages) we only keep cards that
// share a "signature" with at least 2 siblings elsewhere on the page, i.e. a repeated grid.

const PRICE_RE = /[$£€¥₹]\s?\d|\d\s?(?:USD|GBP|EUR|CAD|AUD|CHF)\b/i;
export const MIN_IMG = 90;
export const MIN_CARDS = 3;

export function sizeOf(el) {
  let width = 0, height = 0;
  try {
    const r = el.getBoundingClientRect();
    width = r.width; height = r.height;
  } catch { /* ignore */ }
  if (!width || !height) {
    // Fallbacks for unlaid-out elements (and for tests without a layout engine).
    width = parseFloat(el.style && el.style.width) || parseFloat(el.getAttribute('width')) || el.naturalWidth || 0;
    height = parseFloat(el.style && el.style.height) || parseFloat(el.getAttribute('height')) || el.naturalHeight || 0;
  }
  return { width, height };
}

export function isBigImage(img) {
  const { width, height } = sizeOf(img);
  return width >= MIN_IMG && height >= MIN_IMG;
}

const bigImgs = (el) => [...el.querySelectorAll('img')].filter(isBigImage);

function cardFor(img) {
  const stop = img.ownerDocument.body;
  let el = img.parentElement;
  for (let depth = 0; el && el !== stop && depth < 9; depth++, el = el.parentElement) {
    const imgs = bigImgs(el);
    const links = new Set(imgs.map((i) => i.closest('a') && i.closest('a').href).filter(Boolean));
    if (links.size > 1 || imgs.length > 6) return null; // we've climbed into a multi-card container
    if (PRICE_RE.test(el.textContent || '')) return el;
  }
  return null;
}

function signature(el) {
  const cls = [...el.classList].filter((k) => !/\d|active|hover|visible|loaded|lazy|select|focus|open/i.test(k)).sort();
  return el.tagName + '.' + cls.join('.');
}

export function findProductCards(root = document) {
  const imgs = [...root.querySelectorAll('img')].filter((i) => !i.closest('[data-scf-ui]') && isBigImage(i));
  if (imgs.length < MIN_CARDS) return [];
  const found = new Set();
  for (const img of imgs) {
    const card = cardFor(img);
    if (card) found.add(card);
  }
  const groups = new Map();
  for (const c of found) {
    const s = signature(c);
    if (!groups.has(s)) groups.set(s, []);
    groups.get(s).push(c);
  }
  return [...groups.values()].filter((g) => g.length >= MIN_CARDS).flat();
}
