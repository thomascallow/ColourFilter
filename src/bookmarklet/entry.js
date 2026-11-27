import { boot } from '../core/boot.js';

// Bookmarklet build: settings live in this site's localStorage (so they're per-site), no CORS bypass.
const KEY = 'scf';
const storage = {
  async get() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } },
  async set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } },
  onChange() {},
};

boot({ storage, fetchBase64: null, autoOpen: true, alwaysShowButton: true });
