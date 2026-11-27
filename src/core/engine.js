import { findProductCards } from './cards.js';
import { extractCard } from './extract.js';
import { analyzePixels, loadImageData } from './image.js';
import { hexToOklab } from './color.js';
import { nearest, TOLERANCE, IMAGE_SLACK } from './match.js';
import { PAGE_CSS } from './styles.js';
import { h, injectCss } from './dom.js';

const EMPTY = { total: 0, match: 0, filtered: 0, unknown: 0, pending: 0 };

/** Decide whether a card passes the user's palette. Pure function, easy to test. */
export function decide(x, s) {
  const tol = TOLERANCE[s.strictness] ?? TOLERANCE.normal;
  if (x.options.length) {
    // Swatch/name colours: the item "passes" if ANY available colour is in the palette.
    let best = null;
    for (const o of x.options) {
      const n = nearest(hexToOklab(o.hex), s.season);
      if (!best || n.distance < best.distance) best = { ...n, hex: o.hex, via: o.via };
    }
    return { status: best.distance <= tol ? 'match' : 'miss', ...best };
  }
  if (x.image) {
    if (x.image.confidence < 0.3) return { status: 'unknown' };
    const n = nearest(hexToOklab(x.image.hex), s.season);
    return { status: n.distance <= tol + IMAGE_SLACK ? 'match' : 'miss', via: 'image', hex: x.image.hex, ...n };
  }
  return { status: x.imgState === 'pending' ? 'pending' : 'unknown' };
}

export function createEngine({ getSettings, fetchBase64, onStats = () => {} }) {
  const info = new WeakMap();
  let cards = [];
  let observer = null, scanTimer = null, applyTimer = null, lastScan = 0, cssInjected = false;

  // --- async image analysis with a small concurrency limit and per-URL cache
  const imgCache = new Map();
  const queue = [];
  let running = 0;
  const pump = () => {
    while (running < 4 && queue.length) {
      const job = queue.shift();
      running++;
      job().finally(() => { running--; pump(); });
    }
  };
  const analyseUrl = (url, imgEl) => {
    if (!imgCache.has(url)) {
      imgCache.set(url, new Promise((resolve) => {
        queue.push(async () => {
          try {
            const data = await loadImageData(imgEl, url, fetchBase64);
            resolve(data ? analyzePixels(data) : null);
          } catch { resolve(null); }
        });
        pump();
      }));
    }
    return imgCache.get(url);
  };
  const scheduleApply = () => { clearTimeout(applyTimer); applyTimer = setTimeout(applyAll, 150); };

  function ensureImage(x) {
    if (x.imgState !== 'idle' || x.options.length || !x.imageUrl) return;
    x.imgState = 'pending';
    analyseUrl(x.imageUrl, x.imageEl).then((r) => { x.image = r; x.imgState = 'done'; scheduleApply(); });
  }

  function ensureRel(card) {
    if (card.hasAttribute('data-scf-rel')) return;
    if (getComputedStyle(card).position === 'static') {
      card.style.position = 'relative';
      card.setAttribute('data-scf-rel', '1');
    }
  }

  function mark(card, d, s) {
    const state = d.status === 'match' ? 'show'
      : d.status === 'miss' ? s.mode
      : d.status === 'unknown' ? (s.unknown === 'dim' ? 'dim' : 'show')
      : 'show';
    card.setAttribute('data-scf', state);
    card.setAttribute('data-scf-status', d.status);
    let badge = card.querySelector(':scope > .scf-badge');
    if (d.status === 'match') {
      if (!badge) { badge = h('span', { class: 'scf-badge', 'data-scf-ui': true }, h('i'), h('b')); card.append(badge); ensureRel(card); }
      badge.firstChild.style.background = d.hex;
      badge.lastChild.textContent = d.via === 'image' ? '≈' : '✓';
      badge.title = `${d.via} colour ${d.hex} · ΔE ${d.distance.toFixed(1)} from ${d.nearest}`;
    } else if (badge) badge.remove();
  }

  function clearMarks() {
    for (const el of document.querySelectorAll('[data-scf]')) {
      el.removeAttribute('data-scf');
      el.removeAttribute('data-scf-status');
      const b = el.querySelector(':scope > .scf-badge');
      if (b) b.remove();
      if (el.hasAttribute('data-scf-rel')) { el.style.position = ''; el.removeAttribute('data-scf-rel'); }
    }
  }

  function applyAll() {
    const s = getSettings();
    const st = { ...EMPTY, total: cards.length };
    for (const c of cards) {
      const x = info.get(c);
      if (!x || !c.isConnected) continue;
      if (s.images) ensureImage(x);
      const d = decide(x, s);
      mark(c, d, s);
      if (d.status === 'match') st.match++;
      else if (d.status === 'miss') st.filtered++;
      else if (d.status === 'pending') st.pending++;
      else st.unknown++;
    }
    onStats(st);
  }

  function scan() {
    lastScan = Date.now();
    const s = getSettings();
    const found = findProductCards(document);
    if (!s.enabled || !s.season) {
      clearMarks();
      cards = found;
      onStats({ ...EMPTY, total: found.length, unknown: found.length });
      return;
    }
    for (const c of found) {
      if (info.has(c)) continue;
      const x = extractCard(c);
      info.set(c, x);
      if (s.images) {
        for (const si of x.swatchImgs) {
          analyseUrl(si.url, si.el).then((r) => {
            if (r && !x.options.some((o) => o.hex === r.hex)) { x.options.push({ hex: r.hex, via: 'swatch', label: 'image swatch' }); scheduleApply(); }
          });
        }
      }
    }
    cards = found;
    applyAll();
  }

  return {
    start() {
      if (!cssInjected) { injectCss(document, PAGE_CSS); cssInjected = true; }
      observer = new MutationObserver((muts) => {
        const relevant = muts.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && !(n.closest && n.closest('[data-scf-ui]'))));
        if (!relevant || scanTimer) return;
        const wait = Math.max(400, 900 - (Date.now() - lastScan));
        scanTimer = setTimeout(() => { scanTimer = null; scan(); }, wait);
      });
      observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
      setTimeout(scan, 600);
      window.addEventListener('load', () => setTimeout(scan, 300), { once: true });
    },
    stop() { observer && observer.disconnect(); clearMarks(); },
    update: scan,
    rescan() { cards.forEach((c) => info.delete(c)); imgCache.clear(); scan(); },
  };
}
