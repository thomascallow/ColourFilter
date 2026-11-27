import { JSDOM } from 'jsdom';

export function setupDom(html = '') {
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`, { url: 'https://shop.example/women/dresses' });
  const w = dom.window;
  globalThis.window = w;
  globalThis.document = w.document;
  globalThis.getComputedStyle = w.getComputedStyle.bind(w);
  globalThis.MutationObserver = w.MutationObserver;
  return dom;
}

export const card = (i, extra = '', title = 'Linen dress') =>
  `<li class="product-card"><a href="/p/item-${i}"><img width="200" height="260" src="/img/${i}.jpg" alt="${title}"></a><span>${title}</span><span class="price">£${40 + i}.00</span>${extra}</li>`;
