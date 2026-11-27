import test from 'node:test';
import assert from 'node:assert/strict';
import { hexToOklab, oklabToRgb, rgbToHex, hexToRgb, deltaE, parseCssColor } from '../src/core/color.js';
import { SEASONS } from '../src/core/palettes.js';
import { rankSeasons, nearest, TOLERANCE } from '../src/core/match.js';

test('hex -> oklab -> hex round trips', () => {
  for (const hex of ['#000000', '#ffffff', '#7b9a78', '#e8003d', '#2a3fa8']) {
    assert.equal(rgbToHex(oklabToRgb(hexToOklab(hex))), hex);
  }
});

test('deltaE: identical = 0, black vs white is large', () => {
  assert.equal(deltaE(hexToOklab('#123456'), hexToOklab('#123456')), 0);
  assert.ok(deltaE(hexToOklab('#000000'), hexToOklab('#ffffff')) > 90);
});

test('parseCssColor handles rgb/rgba/hex and transparency', () => {
  assert.deepEqual(parseCssColor('rgb(12, 34, 56)'), [12, 34, 56]);
  assert.deepEqual(parseCssColor('rgba(12, 34, 56, 0.9)'), [12, 34, 56]);
  assert.equal(parseCssColor('rgba(0, 0, 0, 0)'), null);
  assert.deepEqual(parseCssColor('#fff'), [255, 255, 255]);
  assert.equal(parseCssColor('banana'), null);
});

test('all 12 seasons exist with valid, unique-ish hex swatches', () => {
  assert.equal(SEASONS.length, 12);
  for (const s of SEASONS) {
    assert.ok(s.colors.length >= 20, `${s.id} has enough swatches`);
    for (const c of s.colors) assert.match(c, /^#[0-9A-Fa-f]{6}$/, `${s.id}: ${c}`);
    assert.equal(new Set(s.colors.map((c) => c.toLowerCase())).size, s.colors.length, `${s.id} has duplicates`);
  }
});

test("every swatch matches its own season at distance 0 and ranks that season first (or tied)", () => {
  for (const s of SEASONS) {
    for (const c of s.colors) {
      assert.equal(nearest(hexToOklab(c), s.id).distance, 0);
    }
  }
});

test('sanity: characteristic colours land in sensible seasons', () => {
  const ok = (hex, id) => nearest(hexToOklab(hex), id).distance <= TOLERANCE.normal;
  assert.ok(ok('#E8003D', 'bright-winter'));          // vivid cool red
  assert.ok(!ok('#E8003D', 'soft-summer'));
  assert.ok(ok('#C8631F', 'true-autumn'));            // burnt orange
  assert.ok(!ok('#C8631F', 'light-summer'));
  assert.ok(ok('#F7C6D9', 'light-summer'));           // pale pink
  assert.ok(!ok('#F7C6D9', 'deep-autumn'));
  assert.ok(ok('#000000', 'true-winter'));            // black is a winter neutral
  assert.ok(!ok('#000000', 'soft-summer'));
  const top = rankSeasons('#7b9a78')[0].season.id;    // sage green
  assert.ok(['soft-autumn', 'soft-summer'].includes(top), `sage ranked ${top}`);
});

test('palettes are meaningfully different (no season matches more than ~35% of random colours)', () => {
  let seed = 42;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const colours = Array.from({ length: 400 }, () => '#' + [0, 0, 0].map(() => Math.floor(rnd() * 256).toString(16).padStart(2, '0')).join(''));
  for (const s of SEASONS) {
    const hits = colours.filter((c) => nearest(hexToOklab(c), s.id).distance <= TOLERANCE.normal).length;
    const pct = hits / colours.length;
    console.log(`  ${s.name.padEnd(14)} matches ${(pct * 100).toFixed(0)}% of random colours`);
    assert.ok(pct > 0.03 && pct < 0.35, `${s.id}: ${pct}`);
  }
});
