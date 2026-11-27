import { boot } from '../core/boot.js';

const api = globalThis.browser ?? globalThis.chrome;

const storage = {
  async get() { try { const r = await api.storage.local.get('scf'); return (r && r.scf) || {}; } catch { return {}; } },
  async set(v) { try { await api.storage.local.set({ scf: v }); } catch { /* ignore */ } },
  onChange(cb) {
    api.storage.onChanged.addListener((changes, area) => { if (area === 'local' && changes.scf) cb(changes.scf.newValue || {}); });
  },
};

// Image bytes are fetched by the background worker so CORS doesn't block pixel access.
const fetchBase64 = async (url) => { try { return await api.runtime.sendMessage({ type: 'fetch-image', url }); } catch { return null; } };

boot({ storage, fetchBase64 });

api.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === 'toggle-panel' && window.__scf) window.__scf.panel.toggle();
});
