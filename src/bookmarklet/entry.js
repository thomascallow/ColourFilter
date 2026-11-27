import { boot } from '../core/boot.js';
import { byId } from '../core/palettes.js';
const requested = document.currentScript ? new URL(document.currentScript.src).searchParams.get('season') : null;
const selected = byId(requested);
const KEY = 'scf';
const storage = {
  async get() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } },
  async set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } },
  onChange() {},
};
boot({ storage, fetchBase64: null, autoOpen: true, alwaysShowButton: true, initialSeason: selected?.id });
