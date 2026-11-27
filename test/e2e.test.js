import test from 'node:test';
import assert from 'node:assert/strict';
import { setupDom, card } from './helpers.js';

const sw = (hex) => `<span class="swatch" style="width:16px;height:16px;background:${hex}"></span>`;

test('end to end: boots, finds the grid, dims non-matching items, badges matches, hides on request', async () => {
  setupDom(`<ul>
    ${card(1, sw('#c8631f'), 'Wool coat')}              <!-- true-autumn swatch -> match -->
    ${card(2, sw('#ff2e9a'), 'Wool coat')}              <!-- hot pink -> miss -->
    ${card(3, '', 'Rust knit jumper')}                  <!-- name only: rust -> match -->
    ${card(4, '', 'Fuchsia knit jumper')}               <!-- name only: fuchsia -> miss -->
    ${card(5, '', 'Mystery item')}                      <!-- nothing readable, images off -> unknown -->
  </ul>`);

  let store = { season: 'true-autumn', images: false };
  const { boot } = await import('../src/core/boot.js');
  const storage = { get: async () => store, set: async (v) => { store = v; }, onChange: () => {} };
  const inst = await boot({ storage, fetchBase64: null });
  // The engine does its first scan 600ms after start.
  await new Promise((r) => setTimeout(r, 900));

  const status = () => [...document.querySelectorAll('li')].map((li) => li.getAttribute('data-scf-status'));
  assert.deepEqual(status(), ['match', 'miss', 'match', 'miss', 'unknown']);
  assert.deepEqual([...document.querySelectorAll('li')].map((li) => li.getAttribute('data-scf')), ['show', 'dim', 'show', 'dim', 'show']);
  assert.equal(document.querySelectorAll('.scf-badge').length, 2, 'badges only on matches');

  // Drive the UI exactly as a user would: click inside the shadow-DOM panel.
  const shadow = () => [...document.querySelectorAll('div')].map((d) => d.shadowRoot).find(Boolean);
  const hideBtn = shadow().querySelector('button[data-val="hide"]');
  hideBtn.click();
  await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual([...document.querySelectorAll('li')].map((li) => li.getAttribute('data-scf')), ['show', 'hide', 'show', 'hide', 'show']);

  // Choosing a different season re-evaluates without re-extracting.
  const select = shadow().querySelector('select');
  select.value = 'bright-winter';
  select.dispatchEvent(new window.Event('change'));
  await new Promise((r) => setTimeout(r, 50));
  const s2 = status();
  assert.equal(s2[1], 'match', 'hot pink matches bright winter');
  assert.equal(s2[0], 'miss', 'burnt orange no longer matches');

  // Turning the filter off clears everything.
  const toggle = shadow().querySelector('input[type=checkbox]');
  toggle.checked = false;
  toggle.dispatchEvent(new window.Event('change'));
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(document.querySelectorAll('[data-scf]').length, 0);
  assert.equal(document.querySelectorAll('.scf-badge').length, 0);
  inst.engine.stop();
});
