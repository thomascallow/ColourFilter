export const PAGE_CSS = `
[data-scf="dim"]{opacity:.2!important;filter:grayscale(.8)!important;transition:opacity .2s}
[data-scf="dim"]:hover{opacity:.75!important}
[data-scf="hide"]{display:none!important}
.scf-badge{position:absolute;top:8px;left:8px;z-index:5;display:flex;align-items:center;gap:4px;padding:3px 7px 3px 4px;border-radius:999px;background:rgba(255,255,255,.95);box-shadow:0 1px 4px rgba(0,0,0,.3);font:700 11px/1 system-ui,-apple-system,sans-serif;color:#222;pointer-events:none}
.scf-badge i{width:12px;height:12px;border-radius:50%;border:1px solid rgba(0,0,0,.3);display:block}
`;

export const PANEL_CSS = `
:host{all:initial}
*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.wrap{position:fixed;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;align-items:flex-start;gap:8px;z-index:2147483647;
  --bg:#fff;--fg:#1c1b1f;--mut:#6b6872;--line:#e3e0e8;--acc:#6d4aff;--accfg:#fff;--chip:#f3f1f7}
@media (prefers-color-scheme:dark){.wrap{--bg:#232228;--fg:#f2f0f6;--mut:#a9a5b3;--line:#3a3842;--acc:#8c73ff;--accfg:#111;--chip:#2d2b34}}
[hidden]{display:none!important}
.fab{width:48px;height:48px;border-radius:50%;border:0;padding:0;cursor:pointer;background:var(--bg);box-shadow:0 2px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;position:relative}
.fab-dots{width:30px;height:30px;border-radius:50%;background:conic-gradient(#9ACD32 0 25%,#7F8FD6 0 50%,#2A3FA8 0 75%,#C8631F 0 100%);border:2px solid var(--bg);box-shadow:0 0 0 1px var(--line)}
.fab-count{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--acc);color:var(--accfg);font:700 11px/20px system-ui;text-align:center}
.panel{width:min(340px,calc(100vw - 24px));max-height:min(78vh,560px);overflow:auto;background:var(--bg);color:var(--fg);border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.4);padding:14px;font-size:14px;line-height:1.35}
.hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.hd b{font-size:15px}
.x{border:0;background:var(--chip);color:var(--fg);width:32px;height:32px;border-radius:50%;font-size:18px;cursor:pointer}
.row{margin:12px 0}
.lbl{display:block;font-size:12px;color:var(--mut);margin-bottom:5px;font-weight:600;letter-spacing:.02em}
select{width:100%;min-height:44px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--fg);padding:0 10px;font-size:15px}
.pal{display:flex;flex-wrap:wrap;gap:3px;margin-top:8px;min-height:14px}
.pal span{width:14px;height:14px;border-radius:50%;border:1px solid rgba(0,0,0,.18)}
.seg{display:flex;background:var(--chip);border-radius:10px;padding:3px;gap:3px}
.seg button{flex:1;min-height:38px;border:0;border-radius:8px;background:transparent;color:var(--fg);font-size:14px;cursor:pointer}
.seg button.on{background:var(--acc);color:var(--accfg);font-weight:600}
.chk{display:flex;align-items:center;gap:10px;min-height:36px;cursor:pointer}
.chk input{width:20px;height:20px;accent-color:var(--acc)}
.stats{font-size:13px;color:var(--mut);padding:8px 10px;background:var(--chip);border-radius:10px}
.btn{margin-top:8px;width:100%;min-height:40px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font-size:14px;cursor:pointer}
.note{font-size:11px;color:var(--mut);margin-top:10px}
`;
