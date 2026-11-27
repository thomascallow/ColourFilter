import test from 'node:test';
import assert from 'node:assert/strict';
import { setupDom, card } from './helpers.js';

test('detects a repeated product grid and ignores a lone hero + non-product images', async () => {
  const { findProductCards } = await import('../src/core/cards.js');
  setupDom(`
    <img width="1200" height="400" src="/hero.jpg" alt="Sale hero">
    <ul>${[1, 2, 3, 4, 5, 6].map((i) => card(i)).join('')}</ul>
    <div class="story"><img width="300" height="300" src="/blog.jpg"><p>No price here</p></div>`);
  const found = findProductCards(document);
  assert.equal(found.length, 6);
  assert.ok(found.every((c) => c.tagName === 'LI'));
});

test('does not fire on a single product page', async () => {
  const { findProductCards } = await import('../src/core/cards.js');
  setupDom(`<main><img width="600" height="800" src="/big.jpg"><h1>Dress</h1><span>£80.00</span></main>`);
  assert.equal(findProductCards(document).length, 0);
});

test('works when cards are wrapped deeper (grid > cell > article)', async () => {
  const { findProductCards } = await import('../src/core/cards.js');
  const cell = (i) => `<div class="cell"><article class="tile"><div class="media"><img width="180" height="240" src="/${i}.jpg"></div><div class="meta"><p>Top ${i}</p><p>$${20 + i}</p></div></article></div>`;
  setupDom(`<section class="grid">${[1, 2, 3, 4].map(cell).join('')}</section>`);
  const found = findProductCards(document);
  assert.equal(found.length, 4);
  assert.ok(found.every((c) => c.tagName === 'ARTICLE'));
});
