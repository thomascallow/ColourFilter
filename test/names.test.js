import test from 'node:test';
import assert from 'node:assert/strict';
import { parseColorNames } from '../src/core/names.js';

const labels = (t) => parseColorNames(t).map((x) => x.label);

test('finds simple and multi-word colours', () => {
  assert.deepEqual(labels('Sage Green Linen Midi Dress'), ['sage green']);
  assert.deepEqual(labels('Women\'s Royal Blue Blazer'), ['royal blue']);
  assert.deepEqual(labels('off-white / navy stripe'), ['off white', 'navy']);
});

test('applies modifiers, preferring dictionary entries', () => {
  assert.deepEqual(labels('light blue shirt'), ['light blue']);
  const r = parseColorNames('dusty pink knit');
  assert.equal(r[0].label, 'dusty pink');
  assert.match(r[0].hex, /^#[0-9a-f]{6}$/);
});

test('ignores noise phrases and partial words', () => {
  assert.deepEqual(labels('Black Friday deal on Bluetooth speaker'), []);
  assert.deepEqual(labels('Rose gold watch'), []);
  assert.deepEqual(labels('Redwood table'), []);
  assert.deepEqual(labels('Brownie mix'), []);
});

test('handles URL slugs', () => {
  assert.deepEqual(labels('/p/cotton-shirt-burgundy'), ['burgundy']);
});
