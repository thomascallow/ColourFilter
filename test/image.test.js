import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzePixels } from '../src/core/image.js';
import { hexToOklab, deltaE } from '../src/core/color.js';

function make(w, h, fn) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, g, b, a = 255] = fn(x, y);
    data.set([r, g, b, a], (y * w + x) * 4);
  }
  return { data, width: w, height: h };
}
const close = (hex, want, tol = 6) => deltaE(hexToOklab(hex), hexToOklab(want)) < tol;

test('finds a garment colour on a white studio background', () => {
  const img = make(64, 64, (x, y) => (x > 16 && x < 48 && y > 10 && y < 56 ? [123, 154, 120] : [250, 250, 250]));
  const r = analyzePixels(img);
  assert.ok(close(r.hex, '#7b9a78'), r.hex);
  assert.ok(r.confidence > 0.8);
});

test('shading on one garment does not split the colour', () => {
  const img = make(64, 64, (x, y) => {
    if (!(x > 12 && x < 52 && y > 8 && y < 58)) return [245, 245, 245];
    const k = 0.85 + 0.3 * (x / 64); // gradient light -> dark
    return [Math.min(255, 200 * k), Math.min(255, 60 * k), Math.min(255, 70 * k)];
  });
  const r = analyzePixels(img);
  assert.ok(r.confidence > 0.6, `confidence ${r.confidence}`);
  assert.ok(r.hex.startsWith('#'));
});

test('transparent PNG backgrounds are ignored', () => {
  const img = make(64, 64, (x, y) => (x > 16 && x < 48 && y > 16 && y < 48 ? [31, 42, 77, 255] : [0, 0, 0, 0]));
  assert.ok(close(analyzePixels(img).hex, '#1f2a4d'));
});

test('white garment on white background is flagged background-only with low confidence', () => {
  const img = make(64, 64, () => [252, 252, 252]);
  const r = analyzePixels(img);
  assert.equal(r.backgroundOnly, true);
  assert.ok(r.confidence < 0.5);
});

test('multi-colour print yields low confidence', () => {
  const cols = [[200, 30, 30], [30, 160, 60], [30, 60, 200], [240, 200, 30]];
  const img = make(64, 64, (x, y) => (x > 8 && x < 56 && y > 8 && y < 56 ? cols[(Math.floor(x / 6) + Math.floor(y / 6)) % 4] : [250, 250, 250]));
  assert.ok(analyzePixels(img).confidence < 0.6);
});
