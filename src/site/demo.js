import { SEASONS, FAMILIES } from '../core/palettes.js';
import { rankSeasons, TOLERANCE } from '../core/match.js';
import { h } from '../core/dom.js';

const dot = (c, size = 18) => h('span', { class: 'dot', style: `background:${c};width:${size}px;height:${size}px`, title: c });

// Palette gallery
const gallery = document.getElementById('gallery');
for (const f of FAMILIES) {
  gallery.append(h('h3', {}, f));
  for (const s of SEASONS.filter((x) => x.family === f)) {
    gallery.append(h('div', { class: 'season' }, h('div', { class: 'sname' }, s.name, s.aka ? h('small', {}, ` (${s.aka})`) : null), h('div', { class: 'dots' }, s.colors.map((c) => dot(c)))));
  }
}

// Colour tester
const input = document.getElementById('picker');
const text = document.getElementById('hex');
const out = document.getElementById('rank');
function update(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
  out.replaceChildren(...rankSeasons(hex).map((r) => {
    const ok = r.distance <= TOLERANCE.normal;
    return h('tr', { class: ok ? 'ok' : '' },
      h('td', {}, r.season.name),
      h('td', {}, dot(r.nearest, 16), ' ', r.nearest),
      h('td', {}, r.distance.toFixed(1)),
      h('td', {}, ok ? '✓ match' : (r.distance <= TOLERANCE.loose ? '~ loose' : '—')));
  }));
}
input.addEventListener('input', () => { text.value = input.value; update(input.value); });
text.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(text.value)) { input.value = text.value; update(text.value); } });
update(input.value);
