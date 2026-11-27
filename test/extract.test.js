import test from 'node:test';
import assert from 'node:assert/strict';
import { setupDom, card } from './helpers.js';

test('reads swatches from inline background colours', async () => {
  const { extractCard } = await import('../src/core/extract.js');
  setupDom(`<ul>${card(1, `<div class="swatches">
      <span class="swatch" style="width:16px;height:16px;background:#7b9a78"></span>
      <span class="swatch" style="width:16px;height:16px;background:rgb(31,42,77)"></span></div>`, 'Cotton shirt')}</ul>`);
  const x = extractCard(document.querySelector('li'));
  const hexes = x.options.filter((o) => o.via === 'swatch').map((o) => o.hex);
  assert.deepEqual(hexes.sort(), ['#1f2a4d', '#7b9a78']);
});

test('ignores carousel dots', async () => {
  const { extractCard } = await import('../src/core/extract.js');
  setupDom(`<ul>${card(1, `<div class="slick-dots"><i class="dot" style="width:8px;height:8px;background:#ff0000"></i><i class="dot" style="width:8px;height:8px;background:#00ff00"></i></div>`)}</ul>`);
  const x = extractCard(document.querySelector('li'));
  assert.equal(x.options.filter((o) => o.via === 'swatch').length, 0);
});

test('falls back to names in title, alt text and url', async () => {
  const { extractCard } = await import('../src/core/extract.js');
  setupDom(`<ul>${card(1, '', 'Burgundy ribbed knit')}</ul>`);
  const x = extractCard(document.querySelector('li'));
  assert.ok(x.options.some((o) => o.via === 'name' && o.label === 'burgundy'));
});

test('picks the biggest image and resolves its URL', async () => {
  const { extractCard } = await import('../src/core/extract.js');
  setupDom(`<ul>${card(1, '<img width="100" height="100" src="/small.jpg">')}</ul>`);
  const x = extractCard(document.querySelector('li'));
  assert.equal(x.imageUrl, 'https://shop.example/img/1.jpg');
});

test('data-color attribute accepts hex or a colour name', async () => {
  const { extractCard } = await import('../src/core/extract.js');
  setupDom(`<ul>${card(1, '<button data-color="#a63d2f"></button><button data-colour="Sage Green"></button>')}</ul>`);
  const x = extractCard(document.querySelector('li'));
  assert.ok(x.options.some((o) => o.hex === '#a63d2f'));
  assert.ok(x.options.some((o) => o.label === 'sage green'));
});
