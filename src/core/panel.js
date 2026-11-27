import { h, injectCss } from './dom.js';
import { SEASONS, FAMILIES, byId } from './palettes.js';
import { PANEL_CSS } from './styles.js';

/** Floating button + settings panel in a Shadow DOM. Same UI on desktop and mobile. */
export function createPanel({ getSettings, setSettings, rescan, alwaysShowButton }) {
  const host = h('div', { 'data-scf-ui': true });
  const root = host.attachShadow({ mode: 'open' });
  injectCss(root, PANEL_CSS);

  let isOpen = false;
  let fabVisible = !!alwaysShowButton;
  let stats = { total: 0, match: 0, filtered: 0, unknown: 0, pending: 0 };
  const segs = {};

  const seg = (key, options) => {
    const buttons = options.map(([val, label]) => {
      const b = h('button', { type: 'button', onclick: () => setSettings({ [key]: val }) }, label);
      b.dataset.val = val;
      return b;
    });
    segs[key] = buttons;
    return h('div', { class: 'seg', role: 'group' }, buttons);
  };

  const select = h('select', { 'aria-label': 'Season', onchange: (e) => setSettings({ season: e.target.value }) },
    h('option', { value: '' }, 'Choose your season…'),
    FAMILIES.map((f) => h('optgroup', { label: f },
      SEASONS.filter((s) => s.family === f).map((s) => h('option', { value: s.id }, s.aka ? `${s.name} (${s.aka})` : s.name)))));
  const palette = h('div', { class: 'pal' });
  const enabled = h('input', { type: 'checkbox', onchange: (e) => setSettings({ enabled: e.target.checked }) });
  const images = h('input', { type: 'checkbox', onchange: (e) => setSettings({ images: e.target.checked }) });
  const statsEl = h('div', { class: 'stats' });
  const countEl = h('span', { class: 'fab-count' });

  const fab = h('button', { class: 'fab', type: 'button', 'aria-label': 'Seasonal Colour Filter', onclick: () => toggle() },
    h('span', { class: 'fab-dots' }), countEl);

  const panel = h('div', { class: 'panel', role: 'dialog', 'aria-label': 'Seasonal Colour Filter' },
    h('div', { class: 'hd' }, h('b', {}, 'Seasonal Colour Filter'), h('button', { class: 'x', type: 'button', 'aria-label': 'Close', onclick: () => close() }, '×')),
    h('label', { class: 'chk' }, enabled, 'Filter this page'),
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, 'YOUR SEASON'), select, palette),
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, 'NON-MATCHING ITEMS'), seg('mode', [['dim', 'Dim'], ['hide', 'Hide']])),
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, 'MATCH TOLERANCE'), seg('strictness', [['strict', 'Strict'], ['normal', 'Normal'], ['loose', 'Loose']])),
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, 'ITEMS WE CAN’T READ A COLOUR FOR'), seg('unknown', [['show', 'Show'], ['dim', 'Dim']])),
    h('label', { class: 'chk' }, images, 'Analyse product photos'),
    h('div', { class: 'row' }, statsEl, h('button', { class: 'btn', type: 'button', onclick: () => rescan() }, 'Rescan page')),
    h('div', { class: 'note' }, 'Colours come from swatches, names and photos, so expect some misses. Everything runs on your device.'),
  );
  panel.hidden = true;

  root.append(h('div', { class: 'wrap' }, panel, fab));

  function sync() {
    const s = getSettings();
    enabled.checked = !!s.enabled;
    images.checked = !!s.images;
    select.value = s.season || '';
    for (const [key, buttons] of Object.entries(segs)) {
      for (const b of buttons) { const on = b.dataset.val === s[key]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    }
    palette.replaceChildren(...((byId(s.season) || { colors: [] }).colors.map((c) => h('span', { style: `background:${c}`, title: c }))));
    renderStats();
  }

  function renderStats() {
    const s = getSettings();
    if (!s.season) statsEl.textContent = stats.total ? `${stats.total} products found. Choose a season to start.` : 'No product grid detected on this page yet.';
    else if (!s.enabled) statsEl.textContent = 'Filtering is off.';
    else if (!stats.total) statsEl.textContent = 'No product grid detected on this page yet.';
    else statsEl.textContent = `${stats.total} products · ${stats.match} match · ${stats.filtered} filtered · ${stats.unknown} unknown${stats.pending ? ` · ${stats.pending} analysing…` : ''}`;
    countEl.textContent = s.season && s.enabled ? String(stats.match) : '';
    countEl.hidden = !countEl.textContent;
  }

  function render() { panel.hidden = !isOpen; fab.hidden = !(fabVisible || isOpen); }
  function open() { isOpen = true; sync(); render(); }
  function close() { isOpen = false; render(); }
  function toggle() { isOpen ? close() : open(); }

  document.documentElement.append(host);
  sync(); render();

  return {
    open, close, toggle, sync,
    setStats(s) { stats = s; renderStats(); },
    setFabVisible(v) { fabVisible = alwaysShowButton || v; render(); },
  };
}
