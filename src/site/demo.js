import { SEASONS, FAMILIES } from '../core/palettes.js';
import { rankSeasons, TOLERANCE } from '../core/match.js';
import { h } from '../core/dom.js';
const dot = (c, size = 18) => h('span', { class: 'dot', style: `background:${c};width:${size}px;height:${size}px`, title: c });
const gallery = document.getElementById('gallery');
for (const f of FAMILIES) {
  gallery.append(h('h3', {}, f));
  for (const s of SEASONS.filter(x => x.family === f)) {
    gallery.append(h('div', { class: 'season' }, h('div', { class: 'sname' }, s.name, s.aka ? h('small', {}, ` (${s.aka})`) : null), h('div', { class: 'dots' }, s.colors.map(c => dot(c)))));
  }
}
const input = document.getElementById('picker');
const text = document.getElementById('hex');
const out = document.getElementById('rank');
function update(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
  out.replaceChildren(...rankSeasons(hex).map(r => {
    const ok = r.distance <= TOLERANCE.normal;
    return h('tr', { class: ok ? 'ok' : '' }, h('td', {}, r.season.name), h('td', {}, dot(r.nearest, 16), ' ', r.nearest), h('td', {}, r.distance.toFixed(1)), h('td', {}, ok ? '✓ match' : (r.distance <= TOLERANCE.loose ? '~ loose' : '—')));
  }));
}
input.addEventListener('input', () => { text.value = input.value; update(input.value); });
text.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(text.value)) { input.value = text.value; update(text.value); } });
update(input.value);
const selected = SEASONS.find(s => s.id === new URLSearchParams(location.search).get('season'));
if (selected) {
  const notice = document.createElement('div');
  notice.className = 'card';
  const title = document.createElement('strong');
  title.textContent = `Your selected palette: ${selected.name}`;
  const info = document.createElement('p');
  info.textContent = 'Your mobile bookmarklet will select this palette when opened. For the desktop extension, choose this season in its panel.';
  const swatches = document.createElement('div');
  swatches.className = 'dots';
  swatches.append(...selected.colors.map(c => dot(c)));
  notice.append(title, info, swatches);
  const main = document.querySelector('main');
  main.prepend(notice);
  input.value = selected.colors[0]; text.value = input.value; update(input.value);
  const url = new URL('scf.js', location.href); url.searchParams.set('season', selected.id);
  const code = 'javascript:(function(){var s=document.createElement("script");s.src=' + JSON.stringify(url.href) + '+"&t="+Date.now();document.body.appendChild(s)})()';
  document.getElementById('bm').href = code;
  document.getElementById('code').textContent = code;
  document.getElementById('copy').onclick = async function() {
    try { await navigator.clipboard.writeText(code); this.textContent = 'Copied'; }
    catch { this.textContent = 'Copy manually from the code below'; }
  };
}
