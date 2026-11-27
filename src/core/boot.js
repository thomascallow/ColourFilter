import { createEngine } from './engine.js';
import { createPanel } from './panel.js';
import { DEFAULTS } from './settings.js';

/**
 * storage:     { get(): Promise<obj>, set(obj): Promise, onChange(cb) }
 * fetchBase64: (url) => Promise<{mime,b64}|null>   (extension only; bypasses CORS)
 */
export async function boot({ storage, fetchBase64, autoOpen = false, alwaysShowButton = false }) {
  if (window.__scf) { window.__scf.panel.toggle(); return window.__scf; }

  let settings = { ...DEFAULTS, ...(await storage.get()) };
  let panel;
  const engine = createEngine({
    getSettings: () => settings,
    fetchBase64,
    onStats: (s) => { if (panel) { panel.setStats(s); panel.setFabVisible(s.total > 0); } },
  });
  panel = createPanel({
    getSettings: () => settings,
    setSettings: async (patch) => {
      settings = { ...settings, ...patch };
      panel.sync();
      engine.update();
      await storage.set(settings);
    },
    rescan: () => engine.rescan(),
    alwaysShowButton,
  });
  storage.onChange((next) => {
    settings = { ...DEFAULTS, ...next };
    panel.sync();
    engine.update();
  });

  window.__scf = { engine, panel };
  engine.start();
  if (autoOpen) panel.open();
  return window.__scf;
}
