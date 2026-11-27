// Image analysis: find the dominant *garment* colour in a product photo.
// Pipeline: downscale -> detect plain background from the border -> drop background pixels
// -> weight the centre -> k-means in OKLab -> merge near-identical clusters (shading) -> top cluster.

import { rgbToOklab, oklabToRgb, rgbToHex, deltaE } from './color.js';

const SIZE = 64;

export function analyzePixels({ data, width, height }) {
  const n = width * height;
  const lab = new Float32Array(n * 3);
  const ok = new Uint8Array(n);
  let okCount = 0;
  for (let i = 0; i < n; i++) {
    if (data[i * 4 + 3] < 128) continue; // transparent
    const l = rgbToOklab([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);
    lab[i * 3] = l[0]; lab[i * 3 + 1] = l[1]; lab[i * 3 + 2] = l[2];
    ok[i] = 1; okCount++;
  }
  if (!okCount) return null;

  // Background = mean of the border ring, if the ring is fairly uniform.
  const ring = 2;
  let bn = 0, bl = 0, ba = 0, bb = 0, ringTotal = 0;
  const ringIdx = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < ring || y < ring || x >= width - ring || y >= height - ring) {
        ringTotal++;
        const i = y * width + x;
        if (ok[i]) { ringIdx.push(i); bl += lab[i * 3]; ba += lab[i * 3 + 1]; bb += lab[i * 3 + 2]; bn++; }
      }
    }
  }
  let bg = null;
  if (bn > ringTotal * 0.5) {
    const m = [bl / bn, ba / bn, bb / bn];
    let dev = 0;
    for (const i of ringIdx) dev += deltaE(m, [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]]);
    if (dev / bn < 6) bg = m;
  }

  // Foreground points with weights (centre counts more than edges).
  const pts = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (!ok[i]) continue;
      const p = [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]];
      if (bg && deltaE(p, bg) < 8) continue;
      const cx = (x + 0.5) / width, cy = (y + 0.5) / height;
      const w = cx > 0.2 && cx < 0.8 && cy > 0.15 && cy < 0.85 ? 1 : 0.35;
      pts.push({ p, w });
    }
  }
  const hexOf = (p) => rgbToHex(oklabToRgb(p));

  if (pts.length < okCount * 0.05) {
    // Item is (nearly) the same colour as its backdrop, e.g. a white shirt on white.
    return bg ? { hex: hexOf(bg), share: 1, confidence: 0.4, backgroundOnly: true } : null;
  }

  // Deterministic k-means (k=4) on a sample.
  const stride = Math.max(1, Math.floor(pts.length / 1500));
  const sample = pts.filter((_, i) => i % stride === 0);
  const mean = [0, 0, 0];
  let tw = 0;
  for (const { p, w } of sample) { for (let k = 0; k < 3; k++) mean[k] += p[k] * w; tw += w; }
  for (let k = 0; k < 3; k++) mean[k] /= tw;
  let cents = [sample.reduce((a, b) => (deltaE(a.p, mean) <= deltaE(b.p, mean) ? a : b)).p];
  while (cents.length < 4) {
    let far = null, fd = -1;
    for (const s of sample) {
      const d = Math.min(...cents.map((c) => deltaE(s.p, c)));
      if (d > fd) { fd = d; far = s.p; }
    }
    if (fd < 4) break;
    cents.push(far);
  }
  let weights = [];
  for (let it = 0; it < 8; it++) {
    const acc = cents.map(() => [0, 0, 0, 0]);
    for (const { p, w } of sample) {
      let bi = 0, bd = Infinity;
      for (let c = 0; c < cents.length; c++) {
        const d = deltaE(p, cents[c]);
        if (d < bd) { bd = d; bi = c; }
      }
      const a = acc[bi];
      a[0] += p[0] * w; a[1] += p[1] * w; a[2] += p[2] * w; a[3] += w;
    }
    weights = acc.map((a) => a[3]);
    cents = cents.map((c, i) => (acc[i][3] ? [acc[i][0] / acc[i][3], acc[i][1] / acc[i][3], acc[i][2] / acc[i][3]] : c));
  }

  // Merge clusters that are really the same colour in different shading.
  const groups = [];
  cents.map((c, i) => ({ c, w: weights[i] })).sort((a, b) => b.w - a.w).forEach(({ c, w }) => {
    const g = groups.find((x) => deltaE(x.c, c) < 9);
    if (g) {
      const nw = g.w + w;
      g.c = g.c.map((v, k) => (v * g.w + c[k] * w) / nw);
      g.w = nw;
    } else groups.push({ c: [...c], w });
  });
  groups.sort((a, b) => b.w - a.w);
  const total = groups.reduce((s, g) => s + g.w, 0) || 1;
  return { hex: hexOf(groups[0].c), share: groups[0].w / total, confidence: groups[0].w / total, backgroundOnly: false };
}

function drawToImageData(src, sw, sh) {
  const scale = SIZE / Math.max(sw, sh);
  const w = Math.max(1, Math.round(sw * scale)), h = Math.max(1, Math.round(sh * scale));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

/**
 * Get downscaled pixels for an image. Tries, in order:
 *  1. drawing the existing <img> (works for same-origin / CORS-enabled images)
 *  2. fetching via the extension background worker (bypasses CORS)
 *  3. re-loading with crossOrigin="anonymous" (works if the CDN sends CORS headers)
 */
export async function loadImageData(imgEl, url, fetchBase64) {
  if (imgEl && imgEl.complete && imgEl.naturalWidth) {
    try { return drawToImageData(imgEl, imgEl.naturalWidth, imgEl.naturalHeight); } catch { /* tainted canvas */ }
  }
  if (fetchBase64) {
    try {
      const r = await fetchBase64(url);
      if (r && r.b64) {
        const bin = atob(r.b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const bmp = await createImageBitmap(new Blob([bytes], { type: r.mime || 'image/jpeg' }));
        const out = drawToImageData(bmp, bmp.width, bmp.height);
        bmp.close && bmp.close();
        return out;
      }
    } catch { /* fall through */ }
  }
  return new Promise((resolve) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => { try { resolve(drawToImageData(im, im.naturalWidth, im.naturalHeight)); } catch { resolve(null); } };
    im.onerror = () => resolve(null);
    im.src = url;
  });
}
