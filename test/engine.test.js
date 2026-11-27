import test from 'node:test';
import assert from 'node:assert/strict';
import { decide } from '../src/core/engine.js';

const s = (o = {}) => ({ season: 'true-autumn', strictness: 'normal', mode: 'dim', unknown: 'show', ...o });
const x = (options = [], image = null, imgState = 'idle') => ({ options, image, imgState });

test('match if ANY available colour is in the palette', () => {
  const d = decide(x([{ hex: '#000000', via: 'swatch' }, { hex: '#c8631f', via: 'swatch' }]), s());
  assert.equal(d.status, 'match');
  assert.equal(d.hex, '#c8631f');
});

test('miss when no option is close', () => {
  assert.equal(decide(x([{ hex: '#ff2e9a', via: 'name' }]), s()).status, 'miss');
});

test('strictness changes the outcome for a borderline colour (distance ~5)', () => {
  const opts = [{ hex: '#db4e1e', via: 'name' }];
  const strict = decide(x(opts), s({ strictness: 'strict' }));
  const normal = decide(x(opts), s({ strictness: 'normal' }));
  const loose = decide(x(opts), s({ strictness: 'loose' }));
  assert.ok(strict.distance > 4 && strict.distance < 6, `distance ${strict.distance}`);
  assert.equal(strict.status, 'miss');
  assert.equal(normal.status, 'match');
  assert.equal(loose.status, 'match');
});

test('image fallback: low confidence -> unknown; pending -> pending', () => {
  assert.equal(decide(x([], { hex: '#c8631f', confidence: 0.1 }), s()).status, 'unknown');
  assert.equal(decide(x([], null, 'pending'), s()).status, 'pending');
  assert.equal(decide(x([], null, 'done'), s()).status, 'unknown');
  assert.equal(decide(x([], { hex: '#c8631f', confidence: 0.9 }), s()).status, 'match');
});
