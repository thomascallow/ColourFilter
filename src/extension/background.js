const api = globalThis.browser ?? globalThis.chrome;
const MAX_BYTES = 3 * 1024 * 1024;

async function fetchImage(url) {
  if (!/^https?:\/\//i.test(url)) return null;
  const res = await fetch(url, { credentials: 'omit' });
  if (!res.ok) return null;
  const mime = (res.headers.get('content-type') || '').split(';')[0].trim();
  if (!mime.startsWith('image/') || mime === 'image/svg+xml') return null;
  const buf = await res.arrayBuffer();
  if (buf.byteLength > MAX_BYTES) return null;
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return { mime, b64: btoa(bin) };
}

api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'fetch-image') {
    fetchImage(msg.url).then(sendResponse, () => sendResponse(null));
    return true; // async response
  }
  return false;
});

// Toolbar button toggles the in-page panel (this is the only UI, so desktop and mobile behave the same).
const action = api.action ?? api.browserAction;
if (action && action.onClicked) {
  action.onClicked.addListener((tab) => {
    if (tab && tab.id != null) Promise.resolve(api.tabs.sendMessage(tab.id, { type: 'toggle-panel' })).catch(() => {});
  });
}
