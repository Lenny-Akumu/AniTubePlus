const api = globalThis.browser || globalThis.chrome;
const BRIDGE = 'http://127.0.0.1:6473';
const HOST = 'anitube_plus.bridge';
let port = null, native = null, seq = 0, idleT = 0, lastErr = '';
const pend = new Map();

function nat() {
  if (port) return port;
  if (native === false || !api.runtime.connectNative) return null;
  try { port = api.runtime.connectNative(HOST); } catch (e) { native = false; lastErr = String(e); return null; }
  const me = port;
  me.onMessage.addListener(m => {
    native = true;
    const f = m && pend.get(m.id);
    if (f) { pend.delete(m.id); f(m); }
  });
  me.onDisconnect.addListener(() => {
    const e = api.runtime.lastError || me.error;
    if (e) lastErr = e.message || String(e);
    if (port === me) port = null;
    if (native !== true) native = false;
    for (const f of pend.values()) f(null);
    pend.clear();
  });
  return me;
}

function nativeAsk(msg, ms = 2500) {
  const p = nat();
  if (!p) return Promise.resolve(null);
  const id = ++seq;
  return new Promise(res => {
    pend.set(id, res);
    setTimeout(() => { if (pend.delete(id)) res(null); }, ms);
    try { p.postMessage({ ...msg, id }); } catch { pend.delete(id); res(null); }
  });
}

function push(msg) {
  clearTimeout(idleT);
  const p = native !== false && nat();
  if (p) {
    try { p.postMessage(msg); } catch {}
  } else {
    bridge(msg.type === 'clear' ? '/clear' : '/presence', msg.data || {}).catch(() => {});
  }
  if (msg.type === 'clear') idleT = setTimeout(() => { if (port) { port.disconnect(); port = null; } }, 60000);
}

async function status() {
  if (native === false) native = null;
  const n = await nativeAsk({ type: 'status' });
  if (n) return { ok: true, ...n };
  if (!lastData && port) { port.disconnect(); port = null; }
  try { return { ok: true, mode: 'http', ...(await bridge('/status')) }; }
  catch { return { ok: false, installed: native !== false || !/not found|no such|не знайдено/i.test(lastErr), error: lastErr }; }
}
const ALL = { origins: ['<all_urls>'] };
let ffProbe = null;
let presenceTab = null;
let lastData = null;

async function bridge(path, body) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    const r = await fetch(BRIDGE + path, body === undefined ? { signal: ctrl.signal } : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal
    });
    return await r.json();
  } finally { clearTimeout(t); }
}

async function syncProbe() {
  const { discord } = await api.storage.local.get({ discord: false });
  const allowed = await api.permissions.contains(ALL);
  const want = discord && allowed;
  if (api.scripting && api.scripting.registerContentScripts) {
    const ex = await api.scripting.getRegisteredContentScripts({ ids: ['atp-probe'] }).catch(() => []);
    if (want && !ex.length) {
      await api.scripting.registerContentScripts([{ id: 'atp-probe', js: ['content/probe.js'], matches: ['<all_urls>'], allFrames: true, runAt: 'document_idle', persistAcrossSessions: true }]).catch(() => {});
    } else if (!want && ex.length) {
      await api.scripting.unregisterContentScripts({ ids: ['atp-probe'] }).catch(() => {});
    }
  } else if (api.contentScripts && api.contentScripts.register) {
    if (want && !ffProbe) ffProbe = await api.contentScripts.register({ js: [{ file: 'content/probe.js' }], matches: ['<all_urls>'], allFrames: true, runAt: 'document_idle' }).catch(() => null);
    if (!want && ffProbe) { ffProbe.unregister(); ffProbe = null; }
  }
}

api.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || !msg.type) return;
  if (msg.type === 'atp-presence') {
    if (sender.tab) presenceTab = sender.tab.id;
    lastData = { ...msg.data, at: Date.now() };
    push({ type: 'presence', data: msg.data });
  } else if (msg.type === 'atp-presence-clear') {
    if (!sender.tab || sender.tab.id === presenceTab) { lastData = null; push({ type: 'clear' }); }
  } else if (msg.type === 'atp-bridge-status') {
    status().then(reply);
    return true;
  } else if (msg.type === 'atp-presence-last') {
    reply(lastData && Date.now() - lastData.at < 60000 ? lastData : null);
  } else if (msg.type === 'atp-sync-probe') {
    syncProbe().then(() => reply({ ok: true }));
    return true;
  }
});

if (api.tabs && api.tabs.onRemoved) api.tabs.onRemoved.addListener(id => { if (id === presenceTab) { presenceTab = null; lastData = null; push({ type: 'clear' }); } });
api.storage.onChanged.addListener((ch, area) => { if (area === 'local' && 'discord' in ch) syncProbe(); });
if (api.permissions.onAdded) api.permissions.onAdded.addListener(syncProbe);
if (api.permissions.onRemoved) api.permissions.onRemoved.addListener(syncProbe);
syncProbe();

const REPO = 'Lenny-Akumu/AniTubePlus';
const REL_URL = `https://github.com/${REPO}/releases/latest`;
const STORE = { chrome: '', firefox: '' };
const IS_FF = !!(globalThis.browser && globalThis.browser.runtime && globalThis.browser.runtime.getBrowserInfo);
const act = api.action || api.browserAction;
const newer = (a, b) => {
  const x = String(a).split('.').map(n => parseInt(n) || 0), y = String(b).split('.').map(n => parseInt(n) || 0);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};

function badge(on) {
  if (!act) return;
  try {
    act.setBadgeText({ text: on ? '●' : '' });
    if (on) act.setBadgeBackgroundColor({ color: '#ff5a5f' });
    if (on && act.setBadgeTextColor) act.setBadgeTextColor({ color: '#ffffff' });
  } catch {}
}

async function checkUpdate(force) {
  const { updateCheck, upd } = await api.storage.local.get({ updateCheck: true, upd: null });
  if (!updateCheck && !force) { badge(false); return upd; }
  if (!force && upd && Date.now() - upd.at < 6 * 3600e3) { badge(!!upd.newer); return upd; }
  const cur = api.runtime.getManifest().version;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  let res;
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, signal: ctrl.signal });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    const latest = String(j.tag_name || '').replace(/^v/i, '');
    if (!/^\d+(\.\d+)*$/.test(latest)) throw new Error('tag');
    res = { ok: true, cur, latest, newer: newer(latest, cur), url: j.html_url || REL_URL, notes: String(j.body || '').slice(0, 400), at: Date.now() };
  } catch {
    res = { ...(upd || {}), ok: false, cur, newer: upd ? newer(upd.latest, cur) : false, at: Date.now() };
  } finally { clearTimeout(t); }
  await api.storage.local.set({ upd: res });
  badge(res.newer);
  return res;
}

async function applyUpdate() {
  const { upd } = await api.storage.local.get({ upd: null });
  const page = (IS_FF ? STORE.firefox : STORE.chrome) || (upd && upd.url) || REL_URL;
  const open = () => api.tabs.create({ url: page });
  if (!api.runtime.requestUpdateCheck) { await open(); return { opened: true }; }
  try {
    const r = await new Promise(res => {
      try { const p = api.runtime.requestUpdateCheck(v => res(v)); if (p && p.then) p.then(res, () => res(null)); } catch { res(null); }
    });
    const status = r && (r.status || r[0]);
    if (status === 'update_available') {
      if (api.runtime.onUpdateAvailable) api.runtime.onUpdateAvailable.addListener(() => api.runtime.reload());
      setTimeout(() => api.runtime.reload(), 4000);
      return { reloading: true };
    }
  } catch {}
  await open();
  return { opened: true };
}

api.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || !/^atp-update-/.test(msg.type || '')) return;
  if (msg.type === 'atp-update-state') checkUpdate(false).then(reply);
  else if (msg.type === 'atp-update-check') checkUpdate(true).then(reply);
  else if (msg.type === 'atp-update-apply') applyUpdate().then(reply);
  return true;
});
if (api.alarms) {
  api.alarms.create('atp-upd', { periodInMinutes: 360 });
  api.alarms.onAlarm.addListener(a => { if (a.name === 'atp-upd') checkUpdate(false); });
}
if (api.runtime.onStartup) api.runtime.onStartup.addListener(() => checkUpdate(false));
if (api.runtime.onInstalled) api.runtime.onInstalled.addListener(() => checkUpdate(true));
api.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.updateCheck) checkUpdate(false); });
checkUpdate(false);
