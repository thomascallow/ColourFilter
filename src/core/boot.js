import { createEngine } from './engine.js';
import { createPanel } from './panel.js';
import { DEFAULTS } from './settings.js';
import { byId } from './palettes.js';
export async function boot({ storage, fetchBase64, autoOpen = false, alwaysShowButton = false, initialSeason = null }) {
  if (window.__scf) {
    if (byId(initialSeason) && window.__scf.selectSeason) {
      await window.__scf.selectSeason(initialSeason); window.__scf.panel.open();
    } else window.__scf.panel.toggle();
    return window.__scf;
  }
  let settings = { ...DEFAULTS, ...(await storage.get()) };
  if (byId(initialSeason)) { settings.season = initialSeason; await storage.set(settings); }
  let panel;
  const engine = createEngine({
    getSettings: () => settings,
    fetchBase64,
    onStats: (s) => { if (panel) { panel.setStats(s); panel.setFabVisible(s.total > 0); } },
  });
  const setSettings = async (patch) => {
    settings = { ...settings, ...patch }; panel.sync(); engine.update(); await storage.set(settings);
  };
  panel = createPanel({ getSettings: () => settings, setSettings, rescan: () => engine.rescan(), alwaysShowButton });
  storage.onChange((next) => { settings = { ...DEFAULTS, ...next }; panel.sync(); engine.update(); });
  window.__scf = { engine, panel, selectSeason: async (id) => { if (byId(id)) await setSettings({ season: id }); } };
  engine.start();
  if (autoOpen) panel.open();
  return window.__scf;
}
