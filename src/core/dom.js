/** Tiny element builder. Avoids innerHTML so strict CSP / Trusted Types sites don't break us. */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

/** Inject CSS via constructable stylesheets (immune to page CSP), falling back to a <style> tag. */
export function injectCss(root, css) {
  try {
    if (root.adoptedStyleSheets !== undefined && typeof CSSStyleSheet !== 'undefined') {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      return;
    }
  } catch { /* fall through */ }
  const st = document.createElement('style');
  st.textContent = css;
  (root.head || root).appendChild(st);
}
